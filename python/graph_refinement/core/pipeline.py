import structlog
from infrastructure.database.neo4j import Neo4jClient

from graph_refinement.core.context import (
    ExecutionContext,
    OperationRequest,
    OperationResult,
)
from graph_refinement.core.registry import OperationRegistry


class Pipeline:
    def __init__(
        self,
        neo4j_client: Neo4jClient,
        operation_registry: OperationRegistry,
    ) -> None:
        self.logger = structlog.get_logger(__name__)

        self.neo4j_client = neo4j_client
        self.operation_registry = operation_registry

    async def execute(
        self,
        request: OperationRequest,
    ) -> OperationResult:
        operation = self.operation_registry.get(
            request.operation,
            request.version,
        )

        context = ExecutionContext(request=request)

        operation.validate(request.payload)

        result = await self.neo4j_client.execute_write_transaction(
            lambda tx: operation.execute(context, tx)
        )

        return result
