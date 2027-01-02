from ...core.context import ExecutionContext, OperationResult, Row, check_id
from ...core.errors import Code, require
from ...core.operation import BaseOperation
from ...structure import StructureMutation, StructureMutationPlan
from ...structure.model import Placement, PlacementPlan
from ...structure.placement import PlacementManager
from ..inputs import field, ids, rows
from .common import apply_structure
from .inputs import parent, position


def _compile_attach(
    manager: PlacementManager, plan: PlacementPlan, payload: Row
) -> None:
    child_id_list = ids(payload.get("childArchiveIdList"))
    for target in rows(payload.get("parentList")):
        target_parent = parent(target)
        for archive_id in child_id_list:
            manager.create(plan, target_parent, archive_id, position(payload))


async def _compile_reorder_batch(
    manager: PlacementManager, payload: Row
) -> PlacementPlan:
    return await manager.reorder_batch(
        parent(payload.get("parent")), ids(payload.get("placementIdList"))
    )


def _compile_replace(
    manager: PlacementManager, plan: PlacementPlan, previous: Placement, item: Row
) -> None:
    mode = field(item, "onLastPlacement")
    require(mode in ("REJECT", "TRASH"), Code.INVALID_OPERATION)
    manager.replace(
        plan,
        previous,
        check_id(item.get("archiveId")),
        deletion_id=check_id(item.get("deletionId")) if mode == "TRASH" else None,
    )


async def _compile_placement_changes(
    manager: PlacementManager, plan: PlacementPlan, payload: Row
) -> None:
    action = payload["action"]
    require(action in ("MOVE", "REORDER", "DETACH", "REPLACE"), Code.INVALID_OPERATION)

    item_list = rows(payload.get("itemList"))
    placement_id_set = {check_id(item.get("placementId")) for item in item_list}
    current_map = await manager.get_placements(placement_id_set)

    for item in item_list:
        previous = current_map[item["placementId"]]
        require(
            previous.version_id == item.get("expectedVersionId"),
            Code.PLACEMENT_VERSION_CONFLICT,
            placementId=previous.placement_id,
        )

        if action == "MOVE":
            manager.move(plan, previous, parent(item.get("parent")), position(item))
        elif action == "REORDER":
            field(item, "position")
            manager.reorder(plan, previous, position(item))
        elif action == "DETACH":
            manager.close(plan, previous)
        else:
            _compile_replace(manager, plan, previous, item)


class ArchivePlacement(BaseOperation):
    operation = "CONTAINS_POSITION"
    version = "1.0.0"
    REQUIRED_FIELDS = ("action",)

    async def execute(self, context: ExecutionContext) -> OperationResult:
        payload = context.request.payload
        mutation = StructureMutation(context.graph)
        manager = mutation.placement
        plan = StructureMutationPlan()

        if payload["action"] == "ATTACH":
            _compile_attach(manager, plan.placement_plan, payload)
        elif payload["action"] == "REORDER_BATCH":
            plan.placement_plan = await _compile_reorder_batch(manager, payload)
        else:
            await _compile_placement_changes(manager, plan.placement_plan, payload)

        return await apply_structure(context, plan, mutation=mutation)
