import asyncio

import structlog
from infrastructure.database.neo4j import Neo4jClient
from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import (
    ExecutionContext,
    OperationRequest,
    OperationResult,
)
from graph_refinement.core.registry import OperationRegistry
from graph_refinement.operations.equivalence import ScopeChanged
from graph_refinement.services.entity_state import reserve_creation_revision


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

        async def execute_operation(tx: AsyncManagedTransaction) -> OperationResult:
            if request.operation in {"ARCHIVE_CREATE", "CONCEPT_CREATE"}:
                revision, is_new = await reserve_creation_revision(tx, request)
                if not is_new:
                    return OperationResult(
                        metadata={"revision": revision, "replayed": True}
                    )
                context.metadata["revision"] = revision
                return await operation.execute(context, tx)

            # Parent locks alone cannot serialize concurrent cycle checks on
            # disjoint endpoints, or a Trash boundary scan against a new edge.
            if request.operation in {"ARCHIVE_DELETE", "ARCHIVE_RESTORE"} or (
                request.operation == "CONTAINS_POSITION"
                and request.payload.get("action") in {"ATTACH", "APPEND_BATCH"}
            ):
                result = await tx.run(
                    """
                    MATCH (root:Root {singletonKey: "ROOT"})
                    SET root._containmentLock = coalesce(root._containmentLock, 0) + 1
                    RETURN root.singletonKey
                    """
                )
                await result.single(strict=True)
            # Placement-only mutations version their actual parents in Cypher.
            # Archive, file and concept projections can affect multiple scopes.
            if request.operation not in {
                "CONCEPT_EQUIVALENCE",
                "CONTAINS_POSITION",
                "ARCHIVE_DELETE",
                "ARCHIVE_RESTORE",
            }:
                result = await tx.run(
                    """
                    MATCH (root:Root {singletonKey: "ROOT"})
                    SET root._archiveDataRevision =
                        coalesce(root._archiveDataRevision, 1) + 1
                    RETURN root._archiveDataRevision AS revision
                    """
                )
                await result.single(strict=True)
            return await operation.execute(context, tx)

        for attempt in range(6):
            try:
                return await self.neo4j_client.execute_write_transaction(
                    execute_operation
                )
            except ScopeChanged:
                if attempt == 5:
                    raise
                await asyncio.sleep(0.01 * 2**attempt)
        raise AssertionError("unreachable")
