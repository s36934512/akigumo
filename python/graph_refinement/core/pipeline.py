import asyncio
from typing import Final

from infrastructure.database.neo4j import Neo4jClient

from ..operations.equivalence import ScopeChanged
from .context import (
    ExecutionContext,
    GraphContext,
    GraphOperation,
    OperationRequest,
    OperationResult,
    Row,
)
from .errors import Code, GraphError, require
from .registry import OperationRegistry
from .transaction import GraphTransaction

_MAX_SCOPE_ATTEMPTS: Final = 6
_INITIAL_RETRY_DELAY_SECONDS: Final = 0.01


def _validate_output(records: object, metadata: object, operation_id: str) -> None:
    require(
        isinstance(records, list)
        and all(isinstance(record, dict) for record in records)
        and isinstance(metadata, dict),
        Code.GRAPH_INVARIANT_VIOLATION,
        operationId=operation_id,
    )


def _to_operation_result(result: Row) -> OperationResult:
    # Replay bypasses the operation callback, so validate stored output too.
    _validate_output(
        result.get("records"), result.get("metadata"), result["operationId"]
    )
    return OperationResult(
        records=result["records"],
        metadata={
            **result["metadata"],
            "revision": result["revision"],
            "operationId": result["operationId"],
            "operationType": result["operationType"],
            "changed": result["changed"],
        },
    )


class Pipeline:
    def __init__(
        self, neo4j_client: Neo4jClient, operation_registry: OperationRegistry
    ) -> None:
        self.transaction = GraphTransaction(neo4j_client)
        self.operation_registry = operation_registry

    async def execute(self, request: OperationRequest) -> OperationResult:
        command = GraphOperation(
            operation_id=request.operation_id or request.intent_outbox_id,
            operation_type=request.operation,
            payload={"operationVersion": request.version, "payload": request.payload},
            expected_revision=request.expected_revision,
        )

        async def execute_operation(ctx: GraphContext) -> Row:
            # Resolve only on a cache miss so old receipts survive registry changes.
            operation = self.operation_registry.get(request.operation, request.version)
            operation.validate(request.payload)
            context = ExecutionContext(request=request, graph=ctx)
            result = await operation.execute(context, ctx.transaction)
            _validate_output(result.records, result.metadata, ctx.operation_id)
            return {"records": result.records, "metadata": result.metadata}

        attempt = 1
        while True:
            try:
                result = await self.transaction.execute(command, execute_operation)
            except ScopeChanged as error:
                if attempt >= _MAX_SCOPE_ATTEMPTS:
                    raise GraphError(Code.GRAPH_UNAVAILABLE) from error

                # Retry the entire transaction after releasing its locks.
                await asyncio.sleep(_INITIAL_RETRY_DELAY_SECONDS * 2 ** (attempt - 1))
                attempt += 1
            else:
                return _to_operation_result(result)
