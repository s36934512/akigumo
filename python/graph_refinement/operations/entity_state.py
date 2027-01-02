from typing import Literal

from ..core.context import ExecutionContext, OperationResult, Row, check_id
from ..core.operation import BaseOperation
from ..entity_state import Entity, EntityStateManager, StateChange
from ..ontology import validate_entities
from .inputs import field, rows

type EntityKind = Literal["Archive", "Concept"]


def _parse_state_change(item: Row, kind: EntityKind) -> StateChange:
    return StateChange(
        entity=Entity(id=check_id(item.get("id")), kind=kind),
        state_id=check_id(item.get("stateId")),
        name=field(item, "name"),
        created_at=field(item, "stateCreatedAt"),
        expected_state_id=check_id(item.get("expectedStateId")),
        expected_version_id=item.get("expectedVersionId"),
    )


async def edit_states(context: ExecutionContext, kind: EntityKind) -> OperationResult:
    item_list = rows(context.request.payload.get("itemList"))
    change_list = [_parse_state_change(item, kind) for item in item_list]
    entity_id_set = {change.entity.id for change in change_list}

    await validate_entities(
        context.graph,
        entity_id_set if kind == "Archive" else set(),
        entity_id_set if kind == "Concept" else set(),
    )

    result_list = await EntityStateManager(context.graph).apply(change_list)
    id_field = "archiveId" if kind == "Archive" else "conceptId"
    return OperationResult(
        records=[{**row, id_field: row["entityId"]} for row in result_list]
    )


class ConceptEditOperation(BaseOperation):
    operation = "CONCEPT_EDIT"
    version = "1.0.0"

    async def execute(self, context: ExecutionContext) -> OperationResult:
        return await edit_states(context, "Concept")


class ArchiveEditOperation(BaseOperation):
    operation = "ARCHIVE_EDIT"
    version = "1.0.0"

    async def execute(self, context: ExecutionContext) -> OperationResult:
        return await edit_states(context, "Archive")
