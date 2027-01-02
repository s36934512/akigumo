"""Check the equivalence projection with python -m graph_refinement.equivalence [--rebuild]."""

import argparse
import asyncio

from graph_refinement.bootstrap import initialize_root
from graph_refinement.core.context import GraphContext, GraphOperation, Row, new_id
from graph_refinement.core.errors import Code, require
from graph_refinement.core.transaction import GraphTransaction
from graph_refinement.equivalence_projection import maintain_projection
from infrastructure.database.neo4j import Neo4jClient


async def rebuild_equivalence(ctx: GraphContext) -> Row:
    if await maintain_projection(ctx.transaction):
        return {"valid": True}
    valid = await maintain_projection(ctx.transaction, rebuild=True)
    require(valid is True, Code.GRAPH_INVARIANT_VIOLATION, operationId=ctx.operation_id)

    # The projection writes through the raw transaction, bypassing GraphContext.write.
    ctx.changed = True
    return {"valid": True}


async def main() -> None:
    parser = argparse.ArgumentParser(
        description="Check the Concept equivalence projection for inconsistencies."
    )
    parser.add_argument(
        "--rebuild",
        action="store_true",
        help="Rebuild the projection and validate it before committing.",
    )
    args = parser.parse_args()

    client = Neo4jClient()
    try:
        await initialize_root(client)

        if args.rebuild:
            operation = GraphOperation(
                operation_id=new_id(),
                operation_type="REBUILD_EQUIVALENCE",
                payload={},
            )
            await GraphTransaction(client).execute(operation, rebuild_equivalence)
            return

        # Serialize the snapshot with graph writers.
        valid = await client.execute_write_transaction(maintain_projection)
        if valid is not True:
            raise SystemExit("Inconsistent equivalence projection")
    finally:
        await client.close()


if __name__ == "__main__":
    asyncio.run(main())
