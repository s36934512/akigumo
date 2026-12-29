from typing import Any, Literal

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import OperationRequest


async def reserve_creation_revision(
    tx: AsyncManagedTransaction, request: OperationRequest
) -> tuple[int, bool]:
    # Each creation workflow has exactly one domain write. The unique operation
    # key serializes concurrent deliveries even if their transport IDs differ.
    result = await tx.run(
        """
        MERGE (op:DomainOperation {operationId: $operationId})
        ON CREATE SET op.kind = $kind
        RETURN op.kind AS kind, op.revision AS revision
        """,
        operationId=request.workflow_id,
        kind=request.operation,
    )
    record = await result.single(strict=True)

    if record["kind"] != request.operation:
        raise ValueError("Operation ID already used for another operation")
    if record["revision"] is not None:
        return record["revision"], False

    # Direct property dependencies acquire the Root write lock before reading.
    result = await tx.run(
        """
        MATCH (root:Root {singletonKey: "ROOT"})
        MATCH (op:DomainOperation {operationId: $operationId})
        SET root._globalRevision = coalesce(root._globalRevision, 0) + 1,
            root._archiveDataRevision = coalesce(root._archiveDataRevision, 1) + 1
        SET op.revision = root._globalRevision
        RETURN op.revision AS revision
        """,
        operationId=request.workflow_id,
    )
    return (await result.single(strict=True))["revision"], True


async def create_state_projection(
    tx: AsyncManagedTransaction,
    label: Literal["Archive", "Concept"],
    item_list: list[dict[str, Any]],
    revision: int,
) -> None:
    identity_query = (
        "CREATE (entity:Archive {id: item.archiveId})"
        if label == "Archive"
        else "CREATE (entity:Concept {id: item.conceptId})"
    )
    result = await tx.run(
        "UNWIND $itemList AS item "
        + identity_query
        + """
        CREATE (state:EntityState {id: item.stateId, name: item.name})
        CREATE (entity)-[:HAS_STATE {validFromRevision: $revision}]->(state)
        """,
        itemList=item_list,
        revision=revision,
    )
    await result.consume()
