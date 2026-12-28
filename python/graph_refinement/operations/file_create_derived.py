from typing import ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.services.cover import initialize_cover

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
        payload = context.request.payload
        result = await self.register_derived(tx, payload)
        if payload.get("isCoverImage"):
            await initialize_cover(tx, [row["archiveId"] for row in result.records])
        return result

    async def register_derived(self, tx: AsyncManagedTransaction, payload: dict) -> OperationResult:
        query = f"""
        WITH $payload AS data

        MATCH (af:Archive:FileContainer)-[:CONTAINS]->(
            of:File {{id: data.originalFileId}}
        )
        SET af._positionLock = coalesce(af._positionLock, 0) + 1
        SET of.updatedAt = datetime()
        SET of += data.originalFileProps

        {merge_file()}
        {merge_contains("af", "f")}

        FOREACH (_ IN CASE WHEN EXISTS {{ (af)-[:DISPLAY_AS]->(of) }}
            OR NOT EXISTS {{ (af)-[:DISPLAY_AS]->() }} THEN [1] ELSE [] END |
            MERGE (af)-[:DISPLAY_AS]->(f))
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
            payload=payload,
        )
        record = await result.single()

        return OperationResult(
            records=[record.data()] if record else [],
        )
