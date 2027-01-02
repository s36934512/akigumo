"""Interpret one compiled GRAPH_PUBLISH step inside the pipeline's transaction."""

from ...core.context import ExecutionContext, OperationResult, check_id
from ...core.errors import Code, require
from ...core.operation import BaseOperation
from ...ontology import associate
from ...structure import ArchiveParent, StructureMutation, StructureMutationPlan
from ..archive.inputs import cover, define_archive, policy
from ..inputs import field, obj, rows
from .content import compile_content, content_versions
from .placement import compile_edges
from .snapshot import Publication, index_children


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
            current=index_children(current),
            planned=planned,
        )

        await snapshot.verify(ctx, rows(data["preconditions"], empty=True))
        compile_edges(snapshot, mutation, plan, body)
        updates = rows(body.get("contentUpdates"), empty=True)
        await compile_content(snapshot, mutation, plan, updates)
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

        version_list = await content_versions(snapshot, mutation, updates)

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
