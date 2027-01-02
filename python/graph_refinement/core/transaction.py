from collections.abc import Awaitable, Callable
from datetime import UTC, datetime
from typing import TYPE_CHECKING

from neo4j import AsyncManagedTransaction
from neo4j.exceptions import DriverError, Neo4jError

from .context import GraphContext, GraphOperation, Row
from .errors import Code, GraphError, require
from .idempotency import hash_payload, replay_result, save_result
from .revision import commit_revision, lock_graph, read_revision

if TYPE_CHECKING:
    from infrastructure.database.neo4j import Neo4jClient

type GraphMutation = Callable[[GraphContext], Awaitable[Row]]


def _validate_operation(operation: GraphOperation) -> None:
    require(
        isinstance(operation.operation_id, str)
        and bool(operation.operation_id.strip())
        and isinstance(operation.operation_type, str)
        and bool(operation.operation_type.strip())
        and isinstance(operation.payload, dict),
        Code.INVALID_OPERATION,
    )


class GraphTransaction:
    def __init__(self, client: "Neo4jClient") -> None:
        self.client = client

    async def execute(self, operation: GraphOperation, mutate: GraphMutation) -> Row:
        """Keep all mutation effects inside the transaction. The driver may retry."""
        _validate_operation(operation)
        digest = hash_payload(operation)

        async def attempt(tx: AsyncManagedTransaction) -> Row:
            await lock_graph(tx)

            # A committed request can be replayed after its expected revision expires.
            previous = await replay_result(tx, operation, digest)
            if previous is not None:
                return previous

            current = await read_revision(tx, operation.expected_revision)
            ctx = GraphContext(
                transaction=tx,
                operation_id=operation.operation_id,
                operation_type=operation.operation_type,
                payload_hash=digest,
                current_revision=current,
                revision=current + 1,
                timestamp=datetime.now(UTC),
            )

            result = await mutate(ctx)
            require(isinstance(result, dict), Code.GRAPH_INVARIANT_VIOLATION)

            revision = await commit_revision(ctx)
            response = {
                **result,
                "operationId": ctx.operation_id,
                "operationType": ctx.operation_type,
                "revision": str(revision),
                "changed": ctx.changed,
            }
            return await save_result(ctx, response, revision)

        # Preserve driver exceptions inside the callback for managed retries.
        try:
            return await self.client.execute_write_transaction(attempt)
        except (DriverError, Neo4jError) as error:
            code = (
                Code.GRAPH_UNAVAILABLE
                if error.is_retryable()
                else Code.GRAPH_STORAGE_ERROR
            )
            raise GraphError(code) from error
        except (ConnectionError, TimeoutError) as error:
            raise GraphError(Code.GRAPH_UNAVAILABLE) from error
