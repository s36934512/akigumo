from ...core.context import ExecutionContext, OperationResult
from ...core.errors import Code, require
from ...core.operation import BaseOperation
from ...ontology import create_concepts
from .inputs import creation_list


class ConceptCreateOperation(BaseOperation):
    operation = "CONCEPT_CREATE"
    version = "1.0.0"
    REQUIRED_FIELDS = ("itemList",)

    async def execute(self, context: ExecutionContext) -> OperationResult:
        item_list = creation_list(context.request.payload["itemList"])
        require(bool(item_list), Code.INVALID_OPERATION)

        await create_concepts(context.graph, item_list)
        revision = str(context.graph.revision)

        return OperationResult(
            records=[
                {"conceptId": item["conceptId"], "revision": revision}
                for item in item_list
            ]
        )
