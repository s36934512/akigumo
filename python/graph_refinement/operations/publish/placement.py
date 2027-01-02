from ...core.context import Row, check_id
from ...core.errors import Code, require
from ...structure import (
    ArchiveParent,
    OpenPlacement,
    Position,
    StructureMutation,
    StructureMutationPlan,
)
from ..inputs import field, ids, obj, rows
from .snapshot import Publication


def compile_edges(
    snapshot: Publication,
    mutation: StructureMutation,
    plan: StructureMutationPlan,
    input_data: Row,
) -> None:
    edges = plan.placement_plan
    target = snapshot.target.archive_id or "ROOT"
    group_list = rows(input_data.get("placements"), empty=True)
    replacement_list = rows(input_data.get("replacements"), empty=True)
    detachment_list = rows(input_data.get("detachments"), empty=True)
    require(
        not snapshot.container
        or not (group_list or replacement_list or detachment_list or snapshot.planned),
        Code.INVALID_PARENT,
    )

    for item in detachment_list:
        require(item.get("parentId") == target, Code.INVALID_PARENT)
        for archive_id in ids(item.get("childArchiveIdList")):
            mutation.placement.close(edges, snapshot.existing(archive_id))

    _compile_replacements(
        snapshot,
        mutation,
        plan,
        replacement_list,
        bool(detachment_list)
        or any(group.get("parentId") == target for group in group_list),
    )
    _compile_groups(snapshot, plan, group_list)


def _compile_replacements(
    snapshot: Publication,
    mutation: StructureMutation,
    plan: StructureMutationPlan,
    replacement_list: list[Row],
    has_other_target_changes: bool,
) -> None:
    edges = plan.placement_plan
    target = snapshot.target.archive_id or "ROOT"
    for item in replacement_list:
        require(item.get("parentId") == target, Code.INVALID_PARENT)
        children = rows(item.get("childList"), empty=True)
        if item.get("type") == "ALL":
            require(
                snapshot.complete
                and not snapshot.target.is_root
                and len(replacement_list) == 1
                and not has_other_target_changes,
                Code.PLACEMENT_VERSION_CONFLICT,
            )
            for old in snapshot.current.values():
                mutation.placement.close(edges, old)
            spec: Position | str = Position("LAST")
        else:
            require(item.get("type") == "SINGLE", Code.INVALID_OPERATION)
            old = snapshot.existing(check_id(item.get("targetArchiveId")))
            mutation.placement.close(edges, old)
            spec = old.position
        for child in children:
            placement_id = check_id(child.get("placementId"))
            edges.openings.append(
                OpenPlacement(
                    snapshot.target,
                    check_id(child.get("archiveId")),
                    spec,
                    placement_id,
                )
            )
            if isinstance(spec, str):
                spec = Position("AFTER", placement_id)


def _compile_groups(
    snapshot: Publication, plan: StructureMutationPlan, group_list: list[Row]
) -> None:
    edges = plan.placement_plan
    target = snapshot.target.archive_id or "ROOT"
    for group in group_list:
        key = field(group, "parentId")
        require(key == target or check_id(key) in snapshot.planned, Code.INVALID_PARENT)
        parent = snapshot.target if key == target else ArchiveParent(key)
        placement = obj(group.get("placement"))
        mode = field(placement, "type")
        if mode in ("AFTER", "BEFORE"):
            require(parent == snapshot.target, Code.INVALID_PARENT)
            anchor = snapshot.existing(check_id(placement.get("anchorArchiveId")))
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
