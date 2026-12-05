from typing import Any, ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.cypher import (
    merge_collection,
    merge_contains,
    merge_file,
    merge_file_container,
    merge_series,
    merge_work,
)
from graph_refinement.services.contains_position import append_contains


class ArchiveCreateOperation(BaseOperation):
    operation: ClassVar[str] = "ARCHIVE_CREATE"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = (
        "archiveId",
        "archiveType",
        "archiveProps",
        "parentList",
    )

    ARCHIVE_TYPES: ClassVar[dict[str, Any]] = {
        "WORK": merge_work,
        "SERIES": merge_series,
        "COLLECTION": merge_collection,
    }

    def validate(self, payload: dict[str, Any]) -> None:
        super().validate(payload)

        archive_type = payload["archiveType"]

        if archive_type not in self.ARCHIVE_TYPES:
            raise ValueError(f"Unsupported Archive type: {archive_type}")

        parent_list = payload["parentList"]

        if not isinstance(parent_list, list):
            raise TypeError("parentList must be a list")

        root_list = [parent for parent in parent_list if parent.get("type") == "ROOT"]
        archive_parent_list = [
            parent for parent in parent_list if parent.get("type") == "ARCHIVE"
        ]

        if len(root_list) > 1:
            raise ValueError("ROOT cannot be specified more than once")

        if root_list and archive_parent_list:
            raise ValueError("ROOT and ARCHIVE parents cannot coexist")

        archive_id_list = [parent.get("archiveId") for parent in archive_parent_list]

        if len(archive_id_list) != len(set(archive_id_list)):
            raise ValueError("Duplicate Archive parents are not allowed")

        if any(not archive_id for archive_id in archive_id_list):
            raise ValueError("Archive parent ID is required")

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        payload = context.request.payload

        match payload["archiveType"]:
            case "WORK":
                query = f"""    
                WITH $payload AS data
                {merge_work()}
                RETURN
                    aw.id AS archiveId,
                    aw.createdAt = aw.updatedAt AS isNew
                """
            case "SERIES":
                query = f"""
                WITH $payload AS data
                {merge_series()}
                RETURN
                    aw.id AS archiveId,
                    aw.createdAt = aw.updatedAt AS isNew
                """
            case "COLLECTION":
                query = f"""
                WITH $payload AS data
                {merge_collection()}
                RETURN
                    aw.id AS archiveId,
                    aw.createdAt = aw.updatedAt AS isNew
                """
            case _:
                raise ValueError(f"Unsupported Archive type: {payload['archiveType']}")

        result = await tx.run(query, payload=payload)
        record = await result.single()

        if record is None:
            raise ValueError(f"Failed to create Archive: {payload['archiveId']}")

        parent_list = payload["parentList"]

        if not parent_list:
            parent_list = [{"type": "ROOT"}]

        relation_result_list = []

        for parent in parent_list:
            relation_result = await append_contains(
                tx=tx,
                parent_type=parent["type"],
                parent_id=parent.get("archiveId"),
                child_id=payload["archiveId"],
            )

            relation_result_list.append(relation_result)

        return OperationResult(
            records=[
                {
                    **record.data(),
                    "parentList": relation_result_list,
                }
            ],
        )


class ArchiveDeleteOperation(BaseOperation):
    operation: ClassVar[str] = "ARCHIVE_DELETE"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = ("archiveId",)

    def validate(self, payload: dict[str, Any]) -> None:
        self.validate_batch(payload)

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        query = """
        UNWIND $itemList AS data

        MATCH (archive:Archive {id: data.archiveId})
        SET archive:Delete

        RETURN archive.id AS archiveId
        """

        result = await tx.run(
            query,
            itemList=context.request.payload["itemList"],
        )

        records = await result.data()

        return OperationResult(records=records)


class ArchiveRestoreOperation(BaseOperation):
    operation: ClassVar[str] = "ARCHIVE_RESTORE"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = ("archiveId",)

    def validate(self, payload: dict[str, Any]) -> None:
        self.validate_batch(payload)

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        query = """
        UNWIND $itemList AS data

        MATCH (archive:Archive:Delete {id: data.archiveId})
        REMOVE archive:Delete

        RETURN archive.id AS archiveId
        """

        result = await tx.run(
            query,
            itemList=context.request.payload["itemList"],
        )

        records = await result.data()

        return OperationResult(records=records)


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
            DELETE old
        )

        CALL (data, aw) {{
            UNWIND coalesce(data.childrenArchiveList, []) AS group

            {merge_file_container("group")}
            {merge_file("group")}
            {merge_contains("af", "f")}
            MERGE (aw)-[r:CONTAINS]->(af)
            ON CREATE SET r.position = group.position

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
