from typing import ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.services.cover import get_cover_image_ids, initialize_cover

from graph_refinement.services.upload import lock_upload_target
from graph_refinement.services.contains_position import append_locked_batch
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
        payload = context.request.payload
        target = payload.get("target")
        if target:
            parent_id = await lock_upload_target(tx, target)
            if target["operation"] == "IMPORT_WORK":
                await tx.run(f"WITH $payload AS data {merge_work()}", payload=payload)
                await append_locked_batch(tx, "ARCHIVE", parent_id, [payload["archiveId"]])
            elif (target["operation"] != "APPEND_FILES" or target.get("compression") != "EXTRACT"
                  or parent_id != payload["archiveId"]):
                raise ValueError("Invalid extraction target")

            result = await tx.run(f"""
                WITH $payload AS data
                MATCH (aw:Archive:Work {{id:data.archiveId}})
                MERGE (source:Archive:FileContainer {{id:data.fileId}})
                ON CREATE SET source.name=data.fileProps.name, source.createdAt=datetime()
                {merge_file()}
                MERGE (source)-[:CONTAINS]->(f)
                MERGE (source)-[:DISPLAY_AS]->(f)
                MERGE (aw)-[:SOURCE_OF]->(source)
                WITH data, aw
                UNWIND data.childrenArchiveList AS child
                {merge_file_container("child")}
                {merge_file("child")}
                {merge_contains("af", "f")}
                FOREACH (_ IN CASE WHEN EXISTS {{ (af)-[:DISPLAY_AS]->() }} THEN [] ELSE [1] END |
                    MERGE (af)-[:DISPLAY_AS]->(f))
                RETURN aw.id AS archiveId, data.fileId AS sourceFileId, count(*) AS childCount
            """, payload=payload)
            record = await result.single(strict=True)
            await append_locked_batch(tx, "ARCHIVE", payload["archiveId"],
                                      [child["archiveId"] for child in payload["childrenArchiveList"]])
            await initialize_cover(
                tx, get_cover_image_ids(payload["childrenArchiveList"]),
                parent_id if target["operation"] == "IMPORT_WORK" else None,
            )
            return OperationResult(records=[record.data()])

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
            MERGE (af)-[:DISPLAY_AS]->(f)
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
        if record:
            await initialize_cover(tx, get_cover_image_ids(payload["childrenArchiveList"]))

        return OperationResult(
            records=[record.data()] if record else [],
        )
