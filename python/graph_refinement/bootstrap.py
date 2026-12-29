from infrastructure.database.neo4j import Neo4jClient

from graph_refinement.core.pipeline import Pipeline
from graph_refinement.core.registry import OperationRegistry
from graph_refinement.operations import (
    ArchiveCoverOperation,
    ArchiveCreateOperation,
    ArchiveDeleteOperation,
    ArchiveRestoreOperation,
    ArchiveUncompressOperation,
    ConceptAssociationOperation,
    ConceptAssociationRemoveOperation,
    ConceptCreateOperation,
    ConceptDeleteOperation,
    ConceptEditOperation,
    ConceptPairOperation,
    ContainsPositionOperation,
    FileCreateDerivedOperation,
    FileRegistryOperation,
)
from graph_refinement.operations.equivalence import ConceptEquivalenceOperation


async def initialize_root(client: Neo4jClient) -> None:
    for pattern, field in [
        ("(n:DomainOperation)", "operationId"),
        ("(n:Archive)", "id"),
        ("(n:EntityState)", "id"),
        ("(n:Concept)", "id"),
        ("(n:EquivalenceGroup)", "id"),
        ("(n:EquivalenceGate)", "id"),
        ("(n:EquivalenceOperation)", "id"),
        ("()-[n:EQUIVALENT_TO]-()", "pair"),
        ("()-[n:MEMBER_OF]-()", "conceptId"),
    ]:
        await client.execute_write_query(
            f"CREATE CONSTRAINT IF NOT EXISTS FOR {pattern} REQUIRE n.{field} IS UNIQUE"
        )
    await client.execute_write_query(
        """
        CREATE CONSTRAINT root_singleton_key IF NOT EXISTS
        FOR (root:Root)
        REQUIRE root.singletonKey IS UNIQUE
        """
    )

    await client.execute_write_query(
        """
        MERGE (root:Root {singletonKey: $singletonKey})
        ON CREATE SET root.createdAt = datetime()
        SET root._collectionRevision = coalesce(root._collectionRevision, 1),
            root._archiveDataRevision = coalesce(root._archiveDataRevision, 1)
        """,
        {"singletonKey": "ROOT"},
    )


def create_pipeline(
    neo4j_client: Neo4jClient,
) -> Pipeline:
    operation_registry = OperationRegistry(
        operation_list=[
            ArchiveCoverOperation(),
            ArchiveCreateOperation(),
            ArchiveDeleteOperation(),
            ArchiveRestoreOperation(),
            ArchiveUncompressOperation(),
            ConceptAssociationOperation(),
            ConceptAssociationRemoveOperation(),
            ConceptCreateOperation(),
            ConceptEditOperation(),
            ConceptDeleteOperation(),
            ConceptEquivalenceOperation(),
            ConceptPairOperation(),
            ContainsPositionOperation(),
            FileCreateDerivedOperation(),
            FileRegistryOperation(),
        ]
    )

    return Pipeline(
        neo4j_client=neo4j_client,
        operation_registry=operation_registry,
    )
