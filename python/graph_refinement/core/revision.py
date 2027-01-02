from neo4j import AsyncManagedTransaction, AsyncResult
from neo4j.exceptions import ResultNotSingleError

from .context import GraphContext
from .errors import Code, GraphError, require


async def _read_single_integer(result: AsyncResult) -> int:
    """Require one record with one nonnegative integer column."""
    try:
        record = await result.single(strict=True)
    except ResultNotSingleError as error:
        raise GraphError(Code.GRAPH_INVARIANT_VIOLATION) from error

    if record is None or len(record) != 1:
        raise GraphError(Code.GRAPH_INVARIANT_VIOLATION)

    value = record[0]
    if type(value) is not int or value < 0:
        raise GraphError(Code.GRAPH_INVARIANT_VIOLATION)

    return value


async def lock_graph(tx: AsyncManagedTransaction) -> None:
    """Serialize participating writers on the singleton Root until commit or rollback."""
    result = await tx.run(
        """
        MATCH (root:Root {singletonKey: 'ROOT'})
        SET root._mutationLock = true
        REMOVE root._mutationLock
        RETURN count(root)
        """
    )
    root_count = await _read_single_integer(result)
    require(root_count == 1, Code.GRAPH_INVARIANT_VIOLATION, rootCount=root_count)


async def read_revision(
    tx: AsyncManagedTransaction,
    expected: int | str | None,
) -> int:
    """Check the expected revision after locking Root and checking for replay."""
    result = await tx.run(
        """
        MATCH (root:Root {singletonKey: 'ROOT'})
        RETURN root._globalRevision
        """
    )
    current = await _read_single_integer(result)

    if expected is not None:
        require(
            str(expected) == str(current),
            Code.REVISION_CONFLICT,
            expectedRevision=str(expected),
            currentRevision=str(current),
        )

    return current


async def commit_revision(ctx: GraphContext) -> int:
    """Stage the next revision in the caller's transaction only for domain changes."""
    current = ctx.current_revision
    require(type(current) is int and current >= 0)

    if not ctx.changed:
        return current

    revision = ctx.revision
    require(type(revision) is int and revision == current + 1)

    result = await ctx.transaction.run(
        """
        MATCH (root:Root {singletonKey: 'ROOT'})
        WHERE root._globalRevision = $current
        SET root._globalRevision = $revision
        RETURN count(root)
        """,
        current=current,
        revision=revision,
    )
    updated_count = await _read_single_integer(result)
    require(
        updated_count == 1,
        Code.REVISION_CONFLICT,
        expectedRevision=str(current),
        updatedCount=updated_count,
    )
    return revision
