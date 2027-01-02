"""Persist and replay operation results within the graph mutation transaction."""

import hashlib
import json
from typing import Final

from neo4j import AsyncManagedTransaction
from neo4j.exceptions import ResultNotSingleError

from .context import GraphContext, GraphOperation, Row
from .errors import Code, GraphError, require

# ASCII JSON makes the character limit a byte limit as well.
CHUNK_SIZE: Final = 64 * 1024


def canonical_json(value: Row) -> str:
    try:
        return json.dumps(
            value,
            sort_keys=True,
            separators=(",", ":"),
            ensure_ascii=True,
            allow_nan=False,
        )
    except (ValueError, TypeError, RecursionError):
        raise GraphError(Code.INVALID_OPERATION) from None


def hash_payload(operation: GraphOperation) -> str:
    """Compare operation type separately. Expected revision only gates new work."""
    body = canonical_json(operation.payload)
    return hashlib.sha256(body.encode("ascii")).hexdigest()


def _reject_constant(value: str) -> None:
    raise ValueError(value)


def _decode_result(
    body: str, operation_id: str, operation_type: str, revision: int
) -> Row:
    try:
        result = json.loads(body, parse_constant=_reject_constant)
    except (ValueError, RecursionError):
        raise GraphError(
            Code.GRAPH_INVARIANT_VIOLATION, operationId=operation_id
        ) from None

    if not isinstance(result, dict):
        raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, operationId=operation_id)

    require(
        result.get("operationId") == operation_id
        and result.get("operationType") == operation_type
        and result.get("revision") == str(revision)
        and isinstance(result.get("changed"), bool),
        Code.GRAPH_INVARIANT_VIOLATION,
        operationId=operation_id,
    )
    return result


async def replay_result(
    tx: AsyncManagedTransaction, operation: GraphOperation, digest: str
) -> Row | None:
    """Only a missing operation permits a new mutation."""
    require(isinstance(digest, str) and bool(digest), Code.INVALID_OPERATION)
    return await _read_result(
        tx, operation.operation_id, operation.operation_type, expected_digest=digest
    )


async def previous_result(ctx: GraphContext, operation_id: str, kind: str) -> Row:
    """Read a required dependency by ID and type without replaying its request."""
    require(
        operation_id != ctx.operation_id,
        Code.OPERATION_CONFLICT,
        operationId=operation_id,
    )
    receipt = await _read_result(
        ctx.transaction, operation_id, kind, expected_digest=None
    )
    if receipt is None:
        raise GraphError(Code.OPERATION_CONFLICT, operationId=operation_id)
    return receipt


async def _read_result(
    tx: AsyncManagedTransaction,
    operation_id: str,
    operation_type: str,
    *,
    expected_digest: str | None,
) -> Row | None:
    """Load one receipt. Only replay has an independent payload digest to compare."""
    result = await tx.run(
        """
        MATCH (op:GraphOperation {operationId: $id})
        OPTIONAL MATCH (op)-[:HAS_RESULT]->(part:GraphResultPart)
        RETURN
            elementId(op) AS nodeId,
            op.operationType AS kind,
            op.payloadHash AS digest,
            op.revision AS revision,
            op.partCount AS total,
            part.ordinal AS ordinal,
            part.body AS body
        ORDER BY ordinal
        """,
        id=operation_id,
    )
    part_list = await result.data()
    if not part_list:
        return None

    header = part_list[0]
    node_id = header["nodeId"]
    revision = header["revision"]
    total = header["total"]
    require(
        all(part["nodeId"] == node_id for part in part_list)
        and type(total) is int
        and total == len(part_list)
        and isinstance(header["kind"], str)
        and isinstance(header["digest"], str)
        and bool(header["digest"]),
        Code.GRAPH_INVARIANT_VIOLATION,
        operationId=operation_id,
    )
    if type(revision) is not int or revision < 0:
        raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, operationId=operation_id)

    require(
        header["kind"] == operation_type
        and (expected_digest is None or header["digest"] == expected_digest),
        Code.OPERATION_CONFLICT,
        operationId=operation_id,
    )

    for index, part in enumerate(part_list):
        require(
            type(part["ordinal"]) is int
            and part["ordinal"] == index
            and isinstance(part["body"], str)
            and bool(part["body"]),
            Code.GRAPH_INVARIANT_VIOLATION,
            operationId=operation_id,
            expectedOrdinal=index,
        )

    body = "".join(part["body"] for part in part_list)
    return _decode_result(body, operation_id, operation_type, revision)


async def save_result(ctx: GraphContext, result: Row, revision: int) -> Row:
    """Save replay metadata without marking a domain change in GraphContext."""
    body = canonical_json(result)
    response = _decode_result(body, ctx.operation_id, ctx.operation_type, revision)
    require(
        response["changed"] == ctx.changed,
        Code.GRAPH_INVARIANT_VIOLATION,
        operationId=ctx.operation_id,
    )
    part_list = [
        {"ordinal": ordinal, "body": body[offset : offset + CHUNK_SIZE]}
        for ordinal, offset in enumerate(range(0, len(body), CHUNK_SIZE))
    ]

    saved = await ctx.transaction.run(
        """
        CREATE (op:GraphOperation {
            operationId: $id,
            operationType: $kind,
            payloadHash: $digest,
            revision: $revision,
            partCount: size($parts),
            completedAt: $timestamp
        })
        WITH op
        UNWIND $parts AS part
        CREATE (op)-[:HAS_RESULT]->(:GraphResultPart {
            ordinal: part.ordinal,
            body: part.body
        })
        RETURN count(*)
        """,
        id=ctx.operation_id,
        kind=ctx.operation_type,
        digest=ctx.payload_hash,
        revision=revision,
        timestamp=ctx.timestamp,
        parts=part_list,
    )
    try:
        record = await saved.single(strict=True)
    except ResultNotSingleError as error:
        raise GraphError(
            Code.GRAPH_INVARIANT_VIOLATION, operationId=ctx.operation_id
        ) from error

    if record is None or len(record) != 1:
        raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, operationId=ctx.operation_id)

    count = record[0]
    require(
        type(count) is int and count == len(part_list),
        Code.GRAPH_INVARIANT_VIOLATION,
        operationId=ctx.operation_id,
        expectedCount=len(part_list),
        actualCount=count,
    )
    return response
