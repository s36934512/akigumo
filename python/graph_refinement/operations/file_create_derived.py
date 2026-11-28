from typing import ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.cypher import (
    merge_contains,
    merge_file,
)


class FileCreateDerivedOperation(BaseOperation):
    operation: ClassVar[str] = "FILE_CREATE_DERIVED"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = (
        "originalFileId",
        "fileId",
        "originalFileProps",
    )

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        query = f"""
        WITH $payload AS data

        MATCH (af:Archive:FileContainer)-[:CONTAINS]->(
            of:File {{id: data.originalFileId}}
        )
        SET of.updatedAt = datetime()
        SET of += data.originalFileProps

        {merge_file()}
        {merge_contains("af", "f")}

        MERGE (af)-[:DISPLAY_AS]->(f)
        MERGE (of)-[:DERIVED]->(f)

        WITH af, of, f
        OPTIONAL MATCH (af)-[r:DISPLAY_AS]->(of)
        DELETE r

        RETURN
            af.id AS archiveId,
            of.id AS originalFileId,
            f.id AS fileId
        """

        result = await tx.run(
            query,
            payload=context.request.payload,
        )
        record = await result.single()

        return OperationResult(
            records=[record.data()] if record else [],
        )
