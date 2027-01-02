from ...core.context import ExecutionContext, OperationResult, Row
from ...core.errors import Code, require
from ...core.operation import BaseOperation
from ...ontology import delete_concepts
from ..inputs import ids, rows


class ConceptDeleteOperation(BaseOperation):
    operation = "CONCEPT_DELETE"
    version = "1.0.0"

    async def execute(self, context: ExecutionContext) -> OperationResult:
        item_list = rows(context.request.payload.get("itemList"))
        concept_id_list = ids([item.get("conceptId") for item in item_list])
        require(bool(concept_id_list), Code.INVALID_OPERATION)

        affected = await delete_concepts(context.graph, concept_id_list)
        record_list: list[Row] = [
            {"conceptId": concept_id} for concept_id in concept_id_list
        ]
        # The first record carries the archive IDs affected by the entire batch.
        record_list[0]["archiveIdList"] = affected
        return OperationResult(records=record_list)
