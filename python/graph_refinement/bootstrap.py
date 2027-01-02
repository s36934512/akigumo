from typing import Final, LiteralString

from infrastructure.database.neo4j import Neo4jClient

from .core.errors import Code, require
from .core.pipeline import Pipeline
from .core.registry import OperationRegistry
from .operations import (
    ArchiveEditOperation,
    ConceptAssociationOperation,
    ConceptCreateOperation,
    ConceptDeleteOperation,
    ConceptEditOperation,
    ConceptEquivalenceOperation,
    ConceptPairOperation,
)
from .relationship import Relation

_NODE_KEYS: Final[tuple[tuple[LiteralString, LiteralString], ...]] = (
    ("Root", "singletonKey"),
    ("TrashRoot", "singletonKey"),
    ("Archive", "id"),
    ("Concept", "id"),
    ("EntityState", "id"),
    ("File", "id"),
    ("GraphOperation", "operationId"),
    ("EquivalenceGroup", "id"),
    ("EquivalenceGate", "id"),
)

_RELATIONSHIP_KEYS: Final[tuple[tuple[LiteralString, LiteralString], ...]] = (
    ("EQUIVALENT_TO", "pair"),
    ("MEMBER_OF", "conceptId"),
    ("TRASHED", "trashItemId"),
)


async def _ensure_schema(client: Neo4jClient) -> None:
    for label, field in _NODE_KEYS:
        await client.execute_write_query(
            f"CREATE CONSTRAINT IF NOT EXISTS FOR (n:{label}) "
            f"REQUIRE n.{field} IS UNIQUE"
        )

    for relation, field in _RELATIONSHIP_KEYS:
        await client.execute_write_query(
            f"CREATE CONSTRAINT IF NOT EXISTS FOR ()-[r:{relation}]-() "
            f"REQUIRE r.{field} IS UNIQUE"
        )

    for kind in Relation:
        await client.execute_write_query(
            f"CREATE CONSTRAINT IF NOT EXISTS FOR ()-[r:{kind.value}]-() "
            "REQUIRE r.versionId IS UNIQUE"
        )

    # Historical versions of one placement share its placementId.
    await client.execute_write_query(
        "CREATE INDEX IF NOT EXISTS FOR ()-[r:CONTAINS]-() ON (r.placementId)"
    )


async def initialize_root(client: Neo4jClient) -> None:
    """Ensure the schema and both roots without resetting an existing revision."""
    await _ensure_schema(client)

    row_list = await client.execute_write_query(
        """
        MERGE (root:Root {singletonKey: 'ROOT'})
        ON CREATE SET root._globalRevision = 0
        MERGE (:TrashRoot {singletonKey: 'TRASH'})
        RETURN root._globalRevision AS revision
        """
    )
    require(len(row_list) == 1, Code.GRAPH_INVARIANT_VIOLATION)
    revision = row_list[0].get("revision")
    require(type(revision) is int and revision >= 0, Code.GRAPH_INVARIANT_VIOLATION)


def create_pipeline(neo4j_client: Neo4jClient) -> Pipeline:
    registry = OperationRegistry(
        [
            ConceptAssociationOperation(),
            ConceptCreateOperation(),
            ArchiveEditOperation(),
            ConceptEditOperation(),
            ConceptDeleteOperation(),
            ConceptEquivalenceOperation(),
            ConceptPairOperation(),
        ]
    )
    return Pipeline(neo4j_client, registry)
