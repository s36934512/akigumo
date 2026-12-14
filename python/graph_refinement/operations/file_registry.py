from typing import ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.cypher import (
    merge_contains,
    merge_file,
    merge_file_container,
)
from graph_refinement.services.contains_position import append_contains_batch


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

        parent = context.request.payload["parent"]
        item_list = context.request.payload["itemList"]

        result = await tx.run(
            query,
            itemList=item_list,
        )
        records = await result.data()

        await append_contains_batch(
            tx=tx,
            parent_type=parent["type"],
            parent_id=parent.get("archiveId") or parent.get("id"),
            child_id_list=[item["archiveId"] for item in item_list],
        )

        return OperationResult(
            records=records,
        )
