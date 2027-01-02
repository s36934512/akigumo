from ...core.context import ExecutionContext, OperationResult
from ...core.operation import BaseOperation
from ...ontology import associate
from ..inputs import rows


class ConceptAssociationOperation(BaseOperation):
    operation = "CONCEPT_ASSOCIATION"
    version = "1.0.0"

    async def execute(self, context: ExecutionContext) -> OperationResult:
        change_list = rows(context.request.payload.get("changeList"))
        summary = await associate(context.graph, change_list)

        return OperationResult(
            records=[
                {
                    "association": summary,
                    "archiveIdList": summary["archiveIdList"],
                }
            ]
        )
