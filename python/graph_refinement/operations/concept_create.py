from typing import Any, ClassVar

from neo4j import AsyncManagedTransaction

from ..core.context import ExecutionContext, GraphContext, OperationResult, Row
from ..core.operation import BaseOperation
from ..entity_state import Entity, EntityStateManager, StateChange


async def create_concepts(ctx: GraphContext, item_list: list[Row]) -> None:
    change_list = [
        StateChange(Entity(item["conceptId"], "Concept"), item["stateId"], item["name"],
                    item["stateCreatedAt"])
        for item in item_list
    ]
    await ctx.write("""
        UNWIND $batch AS item
        CREATE (c:Concept {id:item.conceptId, createdAt:datetime(item.stateCreatedAt)})
        RETURN count(c)
    """, item_list)
    await EntityStateManager(ctx).apply(change_list)


class ConceptCreateOperation(BaseOperation):
    operation: ClassVar[str] = "CONCEPT_CREATE"
    REQUIRED_FIELDS = ("conceptId", "stateId", "name", "stateCreatedAt")

    def validate(self, payload: dict[str, Any]) -> None:
        self.validate_batch(payload)

    async def execute(
        self, context: ExecutionContext, tx: AsyncManagedTransaction
    ) -> OperationResult:
        item_list = context.request.payload["itemList"]
        await create_concepts(context.graph, item_list)
        return OperationResult(records=[
            {"conceptId": item["conceptId"], "revision": str(context.graph.revision)}
            for item in item_list
        ])
