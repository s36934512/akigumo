from typing import ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.services.cover import get_cover_image_ids, initialize_cover

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.cypher import (
    merge_contains,
    merge_file,
    merge_file_container, merge_work,
)
from graph_refinement.operations.file_create_derived import FileCreateDerivedOperation
from graph_refinement.services.upload import lock_upload_target, lock_upload_layout, apply_upload_layout
from graph_refinement.services.contains_position import append_contains_batch, append_locked_batch


class FileRegistryOperation(BaseOperation):
    operation: ClassVar[str] = "FILE_REGISTRY"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = (
        "fileId",
        "archiveId",
    )

    def validate(self, payload: dict) -> None:
        self.validate_batch(payload)

        parent = payload.get("parent")

        if not isinstance(parent, dict):
            raise TypeError("parent must be an object")

        parent_type = parent.get("type")

        if parent_type not in ("ROOT", "ARCHIVE"):
            raise ValueError(f"Unsupported parent type: {parent_type}")

        if parent_type == "ARCHIVE" and not (parent.get("archiveId") or parent.get("id")):
            raise ValueError("parent.archiveId is required for ARCHIVE")

        item_list = payload.get("itemList")

        if not isinstance(item_list, list) or not item_list:
            raise ValueError("itemList must be a non-empty list")

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        payload = context.request.payload
        target = payload.get("target")
        layout = payload.get("layout")
        first_id = payload["itemList"][0]["archiveId"]
        if layout and not await lock_upload_layout(tx, layout, first_id):
            return OperationResult(records=[{"archiveId": first_id}])
        if target:
            parent_id = await lock_upload_target(tx, target)
            item, = payload["itemList"]
            expected_id = parent_id if target["operation"] == "NEW_VERSION" else item["fileId"]
            if item["archiveId"] != expected_id:
                raise ValueError("Wrong container")
            # A replay may arrive after a later version became current.
            result = await tx.run(
                """
                MATCH (:Archive:FileContainer {id:$id})-[:CONTAINS]->(:File {id:$file})
                RETURN true LIMIT 1
                """,
                id=expected_id, file=item["fileId"],
            )
            if await result.single():
                return OperationResult(records=[{"archiveId": expected_id, "fileId": item["fileId"]}])

            if "expectedDisplayId" in target:
                result = await tx.run(
                    """
                    MATCH (a:Archive:FileContainer {id:$id})
                    RETURN [(a)-[:DISPLAY_AS]->(f:File) | f.id][0] AS current
                    """, id=parent_id,
                )
                if (await result.single(strict=True))["current"] != target["expectedDisplayId"]:
                    raise ValueError("File version changed after confirmation")

        query = f"""
        UNWIND $itemList AS data

        {merge_file()}
        {merge_file_container()}
        {merge_contains("af", "f")}

        // Older non-image extracted files may not have DISPLAY_AS.
        WITH af, f, COLLECT {{
            MATCH (af)-[:CONTAINS]->(previous:File)
            WHERE previous <> f
            RETURN previous ORDER BY previous.createdAt DESC LIMIT 1
        }}[0] AS fallback
        OPTIONAL MATCH (af)-[r:DISPLAY_AS]->(n)

        WITH f, af, r, n, fallback
        ORDER BY n.createdAt DESC

        WITH
            f,
            af,
            coalesce(head(collect(n)), head(collect(fallback))) AS oldNode,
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

        parent = context.request.payload["parent"]
        item_list = context.request.payload["itemList"]

        result = await tx.run(
            query,
            itemList=item_list,
        )
        records = await result.data()

        if layout:
            await apply_upload_layout(tx, layout, first_id)
            destination = layout.get("target") or {}
            await initialize_cover(
                tx, get_cover_image_ids(item_list),
                destination["archiveId"] if destination.get("operation") == "IMPORT_WORK" else None,
            )
            return OperationResult(records=records)

        if target:
            derived = payload.get("derived")
            if derived:
                await FileCreateDerivedOperation().register_derived(tx, derived)
            if target["operation"] == "IMPORT_WORK":
                work = payload["work"]
                await tx.run(f"WITH $work AS data {merge_work()}", work=work)
                await append_locked_batch(tx, "ARCHIVE", parent_id, [work["archiveId"]])
                await append_contains_batch(tx, "ARCHIVE", work["archiveId"], [item["archiveId"]])
            elif target["operation"] == "APPEND_FILES":
                await append_locked_batch(tx, "ARCHIVE", parent_id, [item["archiveId"]])
            has_image = item.get("isCoverImage") or (derived and derived.get("isCoverImage"))
            if target["operation"] != "NEW_VERSION" and has_image:
                await initialize_cover(
                    tx, [item["archiveId"]],
                    parent_id if target["operation"] == "IMPORT_WORK" else None,
                )
            return OperationResult(records=records)

        await append_contains_batch(
            tx=tx,
            parent_type=parent["type"],
            parent_id=parent.get("archiveId") or parent.get("id"),
            child_id_list=[item["archiveId"] for item in item_list],
        )

        await initialize_cover(tx, get_cover_image_ids(item_list))
        return OperationResult(
            records=records,
        )
