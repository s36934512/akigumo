from dataclasses import dataclass
from typing import Final

from ...core.context import ExecutionContext, OperationResult, Row, check_id
from ...core.errors import Code, require
from ...core.operation import BaseOperation
from ...structure import (
    ArchiveParent,
    CloseTrashItem,
    OpenPlacement,
    StructureMutation,
    StructureMutationPlan,
)
from ...structure.model import Placement, PlacementPlan
from ...structure.placement import PlacementManager
from ..inputs import field, rows
from .common import apply_structure
from .inputs import parent, position

_HISTORY_ACTIONS: Final = frozenset({"RESTORE_ORIGINAL", "RESTORE_PLACEMENT"})
_TRASH_ITEM_ACTIONS: Final = frozenset({"RESTORE_ORIGINAL", "RESTORE_TO_PARENT"})
_RESTORE_ACTIONS: Final = (
    _HISTORY_ACTIONS | _TRASH_ITEM_ACTIONS | {"RESTORE_DESCENDANT", "EXTRACT"}
)


@dataclass(frozen=True, slots=True)
class RestoreReferences:
    history_map: dict[str, list[Row]]
    trash_item_map: dict[str, Row]
    placement_map: dict[str, Placement]


async def _load_restore_references(
    mutation: StructureMutation, item_list: list[Row]
) -> RestoreReferences:
    history_id_set: set[str] = set()
    trash_item_id_set: set[str] = set()
    extract_id_set: set[str] = set()

    for item in item_list:
        action = field(item, "action")
        require(
            isinstance(action, str) and action in _RESTORE_ACTIONS,
            Code.INVALID_OPERATION,
        )
        if action in _HISTORY_ACTIONS:
            history_id_set.update(
                check_id(spec.get("placementId"))
                for spec in rows(item.get("placementList"))
            )
        if action in _TRASH_ITEM_ACTIONS:
            trash_item_id_set.add(check_id(item.get("trashItemId")))
        if action == "EXTRACT":
            extract_id_set.add(check_id(item.get("placementId")))

    # Read each reference group once, sequentially on the same transaction.
    return RestoreReferences(
        history_map=await mutation.placement.repo.history(history_id_set),
        trash_item_map=await mutation.trash.repo.items(trash_item_id_set),
        placement_map=await mutation.placement.get_placements(extract_id_set),
    )


def _resolve_trash_item(
    plan: StructureMutationPlan,
    references: RestoreReferences,
    item: Row,
    archive_id: str,
) -> None:
    item_id = item["trashItemId"]
    trash_item = references.trash_item_map[item_id]
    require(trash_item["archiveId"] == archive_id, Code.INVALID_TRASH_SCOPE)
    plan.trash_closings.append(
        CloseTrashItem(
            trash_item_id=item_id,
            resolution="RESTORED",
            expected_version_id=item.get("expectedTrashVersionId"),
        )
    )


def _restore_original_placements(
    plan: PlacementPlan,
    references: RestoreReferences,
    item: Row,
    archive_id: str,
) -> None:
    for spec in rows(item["placementList"]):
        placement_id = spec["placementId"]
        history_list = references.history_map.get(placement_id, [])
        require(bool(history_list), Code.RESTORE_CONFLICT, placementId=placement_id)
        latest = history_list[0]
        relation = latest["rel"]

        if item["action"] == "RESTORE_ORIGINAL":
            trash_item = references.trash_item_map[item["trashItemId"]]
            require(
                relation.get("validToRevision") == trash_item["validFromRevision"],
                Code.RESTORE_CONFLICT,
                placementId=placement_id,
            )

        plan.openings.append(
            OpenPlacement(
                parent=ArchiveParent(latest["parent"]),
                archive_id=archive_id,
                position=relation["position"],
                placement_id=placement_id,
                restore_version_id=check_id(spec.get("versionId")),
            )
        )


def _extract_placement(
    manager: PlacementManager,
    plan: PlacementPlan,
    references: RestoreReferences,
    item: Row,
    archive_id: str,
) -> None:
    previous = references.placement_map[item["placementId"]]
    require(
        previous.archive_id == archive_id
        and previous.version_id == item.get("expectedVersionId"),
        Code.RESTORE_CONFLICT,
    )
    manager.close(plan, previous, extract=True)


def _compile_restore_item(
    manager: PlacementManager,
    plan: StructureMutationPlan,
    references: RestoreReferences,
    item: Row,
) -> None:
    action = item["action"]
    archive_id = check_id(item.get("archiveId"))

    if action in _TRASH_ITEM_ACTIONS:
        _resolve_trash_item(plan, references, item, archive_id)
    elif action in ("RESTORE_DESCENDANT", "EXTRACT"):
        plan.restore_descendant_set.add(archive_id)

    if action in _HISTORY_ACTIONS:
        _restore_original_placements(plan.placement_plan, references, item, archive_id)
    else:
        manager.create(
            plan.placement_plan, parent(item.get("parent")), archive_id, position(item)
        )

    if action == "EXTRACT":
        _extract_placement(manager, plan.placement_plan, references, item, archive_id)


class ArchiveRestore(BaseOperation):
    operation = "ARCHIVE_RESTORE"
    version = "1.0.0"
    REQUIRED_FIELDS = ("itemList",)

    async def execute(self, context: ExecutionContext) -> OperationResult:
        item_list = rows(context.request.payload["itemList"])
        mutation = StructureMutation(context.graph)
        references = await _load_restore_references(mutation, item_list)
        plan = StructureMutationPlan()

        for item in item_list:
            _compile_restore_item(mutation.placement, plan, references, item)

        return await apply_structure(context, plan, mutation=mutation)
