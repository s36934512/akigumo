from typing import ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.cypher import (
    merge_contains,
    merge_file,
    merge_file_container,
)


class FileRegistryOperation(BaseOperation):
    operation: ClassVar[str] = "FILE_REGISTRY"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = (
        "fileId",
        "archiveId",
    )

    def validate(self, payload):
        self.validate_batch(payload)

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        query = f"""
        UNWIND $itemList AS data

        {merge_file()}
        {merge_file_container()}
        {merge_contains("af", "f")}

        OPTIONAL MATCH (af)-[r:DISPLAY_AS]->(n)

        WITH f, af, r, n
        ORDER BY n.createdAt DESC

        WITH
            f,
            af,
            head(collect(n)) AS oldNode,
            collect(r) AS oldRelationships

        FOREACH (r IN oldRelationships |
            DELETE r
        )

        MERGE (af)-[:DISPLAY_AS]->(f)

        FOREACH (n IN CASE
            WHEN oldNode IS NULL OR oldNode = f THEN []
            ELSE [oldNode]
        END |
            MERGE (n)-[:NEXT]->(f)
        )

        RETURN
            f.id AS fileId,
            af.id AS archiveId
        """

        item_list = context.request.payload["itemList"]

        result = await tx.run(
            query,
            itemList=item_list,
        )
        records = await result.data()

        return OperationResult(
            records=records,
        )
