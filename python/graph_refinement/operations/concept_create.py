from typing import Any, ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.services.entity_state import create_state_projection


class ConceptCreateOperation(BaseOperation):
    operation: ClassVar[str] = "CONCEPT_CREATE"
    REQUIRED_FIELDS = ("conceptId", "stateId", "name")

    def validate(self, payload: dict[str, Any]) -> None:
        self.validate_batch(payload)

    async def execute(
        self, context: ExecutionContext, tx: AsyncManagedTransaction
    ) -> OperationResult:
        item_list = context.request.payload["itemList"]
        revision = context.metadata["revision"]

        await create_state_projection(tx, "Concept", item_list, revision)

        return OperationResult(
            records=[
                {"conceptId": item["conceptId"], "revision": revision}
                for item in item_list
            ]
        )
