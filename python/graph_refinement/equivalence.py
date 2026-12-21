"""Run with python -m graph_refinement.equivalence [--rebuild]."""
import argparse
import asyncio

from graph_refinement.bootstrap import initialize_root
from graph_refinement.operations.equivalence import maintain_projection
from infrastructure.database.neo4j import Neo4jClient


async def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--rebuild", action="store_true")
    args = parser.parse_args()
    client = Neo4jClient()
    try:
        await initialize_root(client)
        if not await client.execute_write_transaction(
            lambda tx: maintain_projection(tx, args.rebuild)
        ):
            raise SystemExit("Inconsistent equivalence projection")
    finally:
        await client.close()


if __name__ == "__main__":
    asyncio.run(main())
