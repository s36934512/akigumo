from typing import ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.cypher import (
    merge_contains,
    merge_file,
    merge_file_container,
    merge_work,
)


class ArchiveUncompressOperation(BaseOperation):
    operation: ClassVar[str] = "ARCHIVE_UNCOMPRESS"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = (
        "fileId",
        "archiveId",
        "childrenArchiveList",
    )

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        query = f"""
        WITH $payload AS data

        MATCH (i:Archive:FileContainer {{id: data.fileId}})
        OPTIONAL MATCH (p)-[old:CONTAINS]->(i)
        WITH data, i, p, old, old.position AS position

        {merge_work()}
        MERGE (aw)-[:SOURCE_OF]->(i)

        FOREACH (_ IN CASE WHEN old IS NOT NULL THEN [1] ELSE [] END |
            MERGE (p)-[new:CONTAINS]->(aw)
            ON CREATE SET new.position = position
            SET p._collectionRevision = coalesce(p._collectionRevision, 1) + 1
            DELETE old
        )

        CALL (data, aw) {{
            UNWIND coalesce(data.childrenArchiveList, []) AS group

            {merge_file_container("group")}
            {merge_file("group")}
            {merge_contains("af", "f")}
            MERGE (aw)-[r:CONTAINS]->(af)
            ON CREATE SET r.position = group.position,
                aw._collectionRevision = coalesce(aw._collectionRevision, 1) + 1

            RETURN count(*) AS childCount
        }}

        RETURN
            aw.id AS archiveId,
            i.id AS sourceFileId,
            childCount
        """

        result = await tx.run(query, payload=context.request.payload)
        record = await result.single()

        return OperationResult(
            records=[record.data()] if record else [],
        )
