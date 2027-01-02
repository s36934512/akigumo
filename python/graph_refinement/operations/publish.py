"""Interpret one compiled GRAPH_PUBLISH step inside the pipeline's transaction."""

from dataclasses import dataclass
from dataclasses import field as data_field

from ..core.context import (
    ExecutionContext,
    GraphContext,
    OperationResult,
    Row,
    check_id,
)
from ..core.errors import Code, GraphError, require
from ..core.idempotency import previous_result
from ..core.operation import BaseOperation
from ..ontology import associate
from ..structure import (
    ArchiveParent,
    Content,
    ContentChange,
    OpenPlacement,
    Placement,
    Position,
    StructureMutation,
    StructureMutationPlan,
)
from ..structure.repository import read_archives
from .archive.inputs import cover, define_archive, policy
from .inputs import field, ids, obj, rows


def _index_children(placement_list: list[Placement]) -> dict[str, Placement]:
    child_map = {placement.archive_id: placement for placement in placement_list}
    require(len(child_map) == len(placement_list), Code.PLACEMENT_VERSION_CONFLICT)
    return child_map


def _previous_revision(receipt: Row, archive_id: str, placement_id: str | None) -> str:
    record_list = receipt.get("records")
    if (
        not isinstance(record_list, list)
        or len(record_list) != 1
        or not isinstance(record_list[0], dict)
    ):
        raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, archiveId=archive_id)

    version_list = record_list[0].get("contentVersionList")
    if not isinstance(version_list, list):
        raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, archiveId=archive_id)

    revision_list: list[str] = []
    for version in version_list:
        if not isinstance(version, dict) or "placementId" not in version:
            raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, archiveId=archive_id)
        if (
            version.get("archiveId") == archive_id
            and version["placementId"] == placement_id
        ):
            revision = version.get("validFromRevision")
            if not isinstance(revision, str) or not revision:
                raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, archiveId=archive_id)
            revision_list.append(revision)

    require(
        len(revision_list) == 1, Code.CONTENT_VERSION_CONFLICT, archiveId=archive_id
    )
    return revision_list[0]


@dataclass(slots=True)
class Publication:
    target: ArchiveParent
    container: bool
    current: dict[str, Placement]
    planned: set[str]
    expected: set[str] = data_field(default_factory=set)
    revisions: dict[str, str] = data_field(default_factory=dict)
    complete: bool = False

    async def verify(self, ctx: GraphContext, conditions: list[Row]) -> None:
        existing: set[str] = set()
        if self.target.archive_id is not None:
            existing.add(self.target.archive_id)

        for condition in conditions:
            kind = field(condition, "type")
            if kind == "ARCHIVE_EXISTS":
                existing.add(check_id(condition.get("archiveId")))
            elif kind == "EXPECTED_CONTENT_VERSION":
                archive_id = check_id(condition.get("archiveId"))
                require(archive_id not in self.revisions, Code.CONTENT_VERSION_CONFLICT)
                revision = field(condition, "validFromRevision")
                require(
                    isinstance(revision, str) and bool(revision),
                    Code.CONTENT_VERSION_CONFLICT,
                    archiveId=archive_id,
                )
                self.revisions[archive_id] = revision
            elif kind in ("EXPECTED_CONTAINMENT", "EXPECTED_CHILDREN"):
                ref = obj(condition.get("parentRef"))
                require(
                    (ref.get("type") == "ROOT" and self.target.is_root)
                    or (
                        ref.get("type") == "EXISTING"
                        and check_id(ref.get("archiveId")) == self.target.archive_id
                    ),
                    Code.INVALID_PARENT,
                )
                if kind == "EXPECTED_CHILDREN":
                    children = rows(condition.get("childList"), empty=True)
                    snapshot = {
                        check_id(i.get("archiveId")): check_id(i.get("placementId"))
                        for i in children
                    }
                    require(
                        len(snapshot) == len(children)
                        and snapshot
                        == {k: v.placement_id for k, v in self.current.items()},
                        Code.PLACEMENT_VERSION_CONFLICT,
                    )
                    self.complete = True
                else:
                    archive_id = check_id(condition.get("childArchiveId"))
                    require(
                        archive_id in self.current
                        and self.current[archive_id].placement_id
                        == condition.get("placementId"),
                        Code.PLACEMENT_VERSION_CONFLICT,
                        archiveId=archive_id,
                    )
                    self.expected.add(archive_id)
            elif kind == "FILE_AVAILABLE":
                # Availability is verified in PostgreSQL.
                check_id(condition.get("fileId"))
            else:
                raise GraphError(Code.INVALID_OPERATION)

        archive_map = await read_archives(ctx, existing)
        for archive_id in sorted(existing):
            require(
                archive_id in archive_map, Code.ARCHIVE_NOT_FOUND, archiveId=archive_id
            )
            require(
                not archive_map[archive_id].trashed,
                Code.ARCHIVE_NOT_ACTIVE,
                archiveId=archive_id,
            )
            if archive_id == self.target.archive_id:
                require(
                    archive_map[archive_id].container == self.container,
                    Code.INVALID_PARENT,
                )

    def existing(self, archive_id: str) -> Placement:
        require(
            archive_id in self.expected and archive_id in self.current,
            Code.PLACEMENT_VERSION_CONFLICT,
            archiveId=archive_id,
        )
        return self.current[archive_id]

    def compile_edges(
        self, mutation: StructureMutation, plan: StructureMutationPlan, input_data: Row
    ) -> None:
        edges = plan.placement_plan
        target = self.target.archive_id or "ROOT"
        group_list = rows(input_data.get("placements"), empty=True)
        replacement_list = rows(input_data.get("replacements"), empty=True)
        detachment_list = rows(input_data.get("detachments"), empty=True)
        require(
            not self.container
            or not (group_list or replacement_list or detachment_list or self.planned),
            Code.INVALID_PARENT,
        )

        for item in detachment_list:
            require(item.get("parentId") == target, Code.INVALID_PARENT)
            for archive_id in ids(item.get("childArchiveIdList")):
                mutation.placement.close(edges, self.existing(archive_id))

        self._compile_replacements(
            mutation,
            plan,
            replacement_list,
            bool(detachment_list)
            or any(group.get("parentId") == target for group in group_list),
        )
        self._compile_groups(plan, group_list)

    def _compile_replacements(
        self,
        mutation: StructureMutation,
        plan: StructureMutationPlan,
        replacement_list: list[Row],
        has_other_target_changes: bool,
    ) -> None:
        edges = plan.placement_plan
        target = self.target.archive_id or "ROOT"
        for item in replacement_list:
            require(item.get("parentId") == target, Code.INVALID_PARENT)
            children = rows(item.get("childList"), empty=True)
            if item.get("type") == "ALL":
                require(
                    self.complete
                    and not self.target.is_root
                    and len(replacement_list) == 1
                    and not has_other_target_changes,
                    Code.PLACEMENT_VERSION_CONFLICT,
                )
                for old in self.current.values():
                    mutation.placement.close(edges, old)
                spec: Position | str = Position("LAST")
            else:
                require(item.get("type") == "SINGLE", Code.INVALID_OPERATION)
                old = self.existing(check_id(item.get("targetArchiveId")))
                mutation.placement.close(edges, old)
                spec = old.position
            for child in children:
                placement_id = check_id(child.get("placementId"))
                edges.openings.append(
                    OpenPlacement(
                        self.target,
                        check_id(child.get("archiveId")),
                        spec,
                        placement_id,
                    )
                )
                if isinstance(spec, str):
                    spec = Position("AFTER", placement_id)

    def _compile_groups(
        self, plan: StructureMutationPlan, group_list: list[Row]
    ) -> None:
        edges = plan.placement_plan
        target = self.target.archive_id or "ROOT"
        for group in group_list:
            key = field(group, "parentId")
            require(key == target or check_id(key) in self.planned, Code.INVALID_PARENT)
            parent = self.target if key == target else ArchiveParent(key)
            placement = obj(group.get("placement"))
            mode = field(placement, "type")
            if mode in ("AFTER", "BEFORE"):
                require(parent == self.target, Code.INVALID_PARENT)
                anchor = self.existing(check_id(placement.get("anchorArchiveId")))
                spec = Position(mode, anchor.placement_id)
            else:
                require(mode in ("APPEND", "PREPEND"), Code.INVALID_PLACEMENT_POSITION)
                spec = Position("FIRST" if mode == "PREPEND" else "LAST")
            for child in rows(group.get("childList")):
                edges.openings.append(
                    OpenPlacement(
                        parent,
                        check_id(child.get("archiveId")),
                        spec,
                        check_id(child.get("placementId")),
                    )
                )

    async def compile_content(
        self,
        mutation: StructureMutation,
        plan: StructureMutationPlan,
        updates: list[Row],
    ) -> None:
        # The backend compiler splits successive versions into dependent transactions.
        require(len(updates) <= 1, Code.INVALID_OPERATION)
        for update in updates:
            archive_id = check_id(update.get("archiveId"))
            expected = self.revisions.get(archive_id)
            if self.container:
                require(
                    archive_id == self.target.archive_id, Code.INVALID_CONTENT_TARGET
                )
                placement_id = None
            else:
                placement_id = self.existing(archive_id).placement_id

            previous = update.get("previousPublishOperationId")
            if previous is not None:
                receipt = await previous_result(
                    mutation.ctx, check_id(previous), "UPLOAD_PUBLISH"
                )
                require(
                    expected is None,
                    Code.CONTENT_VERSION_CONFLICT,
                    archiveId=archive_id,
                )
                expected = _previous_revision(receipt, archive_id, placement_id)

            current = await mutation.content.get_current_content(archive_id)
            if not current or expected != str(current["validFromRevision"]):
                raise GraphError(Code.CONTENT_VERSION_CONFLICT, archiveId=archive_id)
            content = Content.from_publish(obj(update.get("content")))
            if any(
                current.get(key) != value for key, value in content.as_dict().items()
            ):
                plan.content_changes.append(
                    ContentChange(archive_id, content, current["versionId"])
                )

    async def content_versions(
        self, mutation: StructureMutation, updates: list[Row]
    ) -> list[Row]:
        if not updates:
            return []

        final_map = _index_children(await mutation.placement.get_children(self.target))
        version_list: list[Row] = []
        for update in updates:
            archive_id = update["archiveId"]
            current_content = await mutation.content.get_current_content(archive_id)
            if current_content is None:
                raise GraphError(Code.CONTENT_VERSION_CONFLICT)
            placement = final_map.get(archive_id)
            version_list.append(
                {
                    "archiveId": archive_id,
                    "placementId": placement.placement_id
                    if placement is not None
                    else None,
                    "validFromRevision": str(current_content["validFromRevision"]),
                }
            )
        return version_list


class GraphPublish(BaseOperation):
    operation = "UPLOAD_PUBLISH"
    version = "1.0.0"
    REQUIRED_FIELDS = ("operationId", "target", "input", "preconditions")

    async def execute(self, context: ExecutionContext) -> OperationResult:
        data = context.request.payload
        ctx = context.graph
        require(
            check_id(data["operationId"]) == ctx.operation_id, Code.OPERATION_CONFLICT
        )

        target = obj(data["target"])
        kind = field(target, "type")
        require(kind in ("ROOT", "ARCHIVE", "FILE_CONTAINER"), Code.INVALID_PARENT)
        parent = ArchiveParent(
            None if kind == "ROOT" else check_id(target.get("archiveId"))
        )
        body = obj(data["input"])
        require(body.get("type") == "GRAPH_PUBLISH", Code.INVALID_OPERATION)

        plan = StructureMutationPlan(cover_policy=policy(data))
        mutation = StructureMutation(ctx)
        for definition in rows(body.get("definitions"), empty=True):
            require(
                definition.get("type") == "ARCHIVE"
                or (
                    definition.get("type") == "FILE_CONTAINER"
                    and "content" in definition
                ),
                Code.INVALID_CONTENT_TARGET,
            )
            define_archive(plan, definition)

        planned = {archive.archive_id for archive in plan.new_archive_list}
        require(len(planned) == len(plan.new_archive_list), Code.INVALID_OPERATION)
        current = await mutation.placement.get_children(parent)
        snapshot = Publication(
            target=parent,
            container=kind == "FILE_CONTAINER",
            current=_index_children(current),
            planned=planned,
        )

        await snapshot.verify(ctx, rows(data["preconditions"], empty=True))
        snapshot.compile_edges(mutation, plan, body)
        updates = rows(body.get("contentUpdates"), empty=True)
        await snapshot.compile_content(mutation, plan, updates)
        plan.cover_changes.extend(
            cover(i) for i in rows(body.get("coverList", []), empty=True)
        )

        association_list = rows(body.get("changeList", []), empty=True)
        allowed_set = planned | {p.archive_id for p in plan.placement_plan.openings}
        if parent.archive_id:
            allowed_set.add(parent.archive_id)
        require(
            all(c.archive_id in allowed_set for c in plan.cover_changes)
            and all(
                check_id(i.get("archiveId")) in allowed_set for i in association_list
            ),
            Code.INVALID_OPERATION,
        )
        require(
            set(snapshot.revisions) <= {check_id(i.get("archiveId")) for i in updates},
            Code.CONTENT_VERSION_CONFLICT,
        )
        require(
            updates
            or plan.placement_plan.openings
            or plan.placement_plan.closings
            or association_list
            or plan.cover_changes,
            Code.INVALID_OPERATION,
        )

        result = await mutation.apply(plan)
        if association_list:
            result["association"] = await associate(ctx, association_list)

        version_list = await snapshot.content_versions(mutation, updates)

        record = {
            "operationId": ctx.operation_id,
            "revision": str(ctx.revision if ctx.changed else ctx.current_revision),
            "archiveIdList": sorted(
                set(result["affectedSearchArchiveIdList"])
                | {i["archiveId"] for i in association_list + updates}
            ),
            "placementIdList": sorted(
                p.placement_id for p in plan.placement_plan.openings
            ),
            "contentVersionList": version_list,
        }
        return OperationResult(records=[record], metadata={"mutation": result})
