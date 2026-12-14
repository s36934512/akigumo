from typing import Any, ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation


class ArchiveDeleteOperation(BaseOperation):
    operation: ClassVar[str] = "ARCHIVE_DELETE"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = (
        "deletionId",
        "parent",
        "archiveIdList",
    )

    PARENT_TYPES: ClassVar[tuple[str, ...]] = (
        "ROOT",
        "ARCHIVE",
    )

    def validate(self, payload: dict[str, Any]) -> None:
        super().validate(payload)

        parent = payload["parent"]

        if not isinstance(parent, dict):
            raise TypeError("parent must be an object")

        parent_type = parent.get("type")

        if parent_type not in self.PARENT_TYPES:
            raise ValueError(f"Unsupported parent type: {parent_type}")

        if parent_type == "ARCHIVE" and not parent.get("archiveId"):
            raise ValueError("archiveId is required for ARCHIVE parent")

        archive_id_list = payload["archiveIdList"]

        if not isinstance(archive_id_list, list) or not archive_id_list:
            raise ValueError("archiveIdList must be a non-empty list")

        if any(not isinstance(item, str) or not item for item in archive_id_list):
            raise ValueError("archiveIdList contains invalid IDs")

        if len(archive_id_list) != len(set(archive_id_list)):
            raise ValueError("archiveIdList contains duplicate IDs")

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        payload = context.request.payload

        await self._validate_archive_children(
            tx,
            payload["deletionId"],
            payload["parent"],
            payload["archiveIdList"],
        )

        relationship_list = await self._get_deletion_relationship_list(
            tx,
            payload["deletionId"],
            payload["parent"],
            payload["archiveIdList"],
        )

        boundary_node_list = await self._get_deletion_boundary_list(
            tx,
            relationship_list,
        )

        keep_node_list = await self._get_deletion_keep_node_list(
            tx,
            relationship_list,
            boundary_node_list,
        )

        records = await self._mark_deletion_relationship_list(
            tx,
            payload["deletionId"],
            relationship_list,
            keep_node_list,
        )

        return OperationResult(records=records)

    async def _validate_archive_children(
        self,
        tx: AsyncManagedTransaction,
        deletion_id: str,
        parent: dict[str, Any],
        archive_id_list: list[str],
    ) -> None:
        parameters: dict[str, Any] = {
            "archiveIdList": archive_id_list,
            "deletionId": deletion_id,
        }

        if parent["type"] == "ROOT":
            parent_match = """
            MATCH (parent:Root {singletonKey: "ROOT"})
            """

        else:
            parent_match = """
            MATCH (parent:Archive {id: $parentArchiveId})
            """
            parameters["parentArchiveId"] = parent["archiveId"]

        query = f"""
        {parent_match}

        UNWIND $archiveIdList AS archiveId

        OPTIONAL MATCH
            (parent)-[relationship:CONTAINS]->(child:Archive {{id: archiveId}})

        WITH
            count(DISTINCT archiveId) AS requestedCount,
            count(DISTINCT CASE
                WHEN relationship.deletedAt IS NULL
                OR relationship.deletionId = $deletionId
                THEN child.id
            END) AS matchedCount

        RETURN requestedCount, matchedCount
        """

        result = await tx.run(query, parameters)
        record = await result.single()

        if record is None:
            raise ValueError("Parent does not exist")

        if record["requestedCount"] != record["matchedCount"]:
            raise ValueError(
                "One or more archives are not active direct children of the parent"
            )

    async def _get_deletion_relationship_list(
        self,
        tx: AsyncManagedTransaction,
        deletion_id: str,
        parent: dict[str, Any],
        archive_id_list: list[str],
    ) -> list[dict[str, Any]]:
        parameters: dict[str, Any] = {
            "archiveIdList": archive_id_list,
            "deletionId": deletion_id,
        }

        if parent["type"] == "ROOT":
            parent_match = """
            MATCH (parent:Root {singletonKey: "ROOT"})
            """
        else:
            parent_match = """
            MATCH (parent:Archive {id: $parentArchiveId})
            """
            parameters["parentArchiveId"] = parent["archiveId"]

        query = f"""
        {parent_match}

        UNWIND $archiveIdList AS archiveId

        MATCH
            (parent)-[entry:CONTAINS]->(entryArchive:Archive {{id: archiveId}})
        WHERE entry.deletedAt IS NULL
            OR entry.deletionId = $deletionId

        MATCH path =
            (entryArchive)-[:CONTAINS*0..]->(descendant:Archive)
        WHERE ALL(
            relationship IN relationships(path)
            WHERE relationship.deletedAt IS NULL
                OR relationship.deletionId = $deletionId
        )

        UNWIND [entry] + relationships(path) AS relationship

        WITH DISTINCT relationship

        RETURN
            elementId(relationship) AS relationshipId,
            startNode(relationship).id AS startArchiveId,
            endNode(relationship).id AS endArchiveId
        """

        result = await tx.run(query, parameters)
        record_list = await result.data()

        if not record_list:
            raise ValueError("No active relationships found for the deletion")

        return record_list

    async def _get_deletion_boundary_list(
        self,
        tx: AsyncManagedTransaction,
        relationship_list: list[dict[str, Any]],
    ) -> list[str]:
        query = """
        UNWIND $relationshipList AS data

        WITH DISTINCT data.endArchiveId AS archiveId

        MATCH (archive:Archive {id: archiveId})

        WHERE EXISTS {
            MATCH (externalParent:Archive)-[relationship:CONTAINS]->(archive)
            WHERE relationship.deletedAt IS NULL
            AND NOT elementId(relationship) IN $relationshipIdList
        }

        RETURN DISTINCT archive.id AS archiveId
        """

        parameters = {
            "relationshipList": relationship_list,
            "relationshipIdList": [
                item["relationshipId"] for item in relationship_list
            ],
        }

        result = await tx.run(query, parameters)
        record_list = await result.data()

        return [record["archiveId"] for record in record_list]

    async def _get_deletion_keep_node_list(
        self,
        tx: AsyncManagedTransaction,
        relationship_list: list[dict[str, Any]],
        boundary_node_list: list[str],
    ) -> list[str]:
        if not boundary_node_list:
            return []

        query = """
        UNWIND $boundaryNodeList AS boundaryArchiveId

        MATCH (boundary:Archive {id: boundaryArchiveId})

        MATCH path =
            (boundary)-[:CONTAINS*0..]->(keepArchive:Archive)

        WHERE ALL(
            relationship IN relationships(path)
            WHERE relationship.deletedAt IS NULL
            AND elementId(relationship) IN $relationshipIdList
        )

        RETURN DISTINCT keepArchive.id AS archiveId
        """

        parameters = {
            "boundaryNodeList": boundary_node_list,
            "relationshipIdList": [
                item["relationshipId"] for item in relationship_list
            ],
        }

        result = await tx.run(query, parameters)
        record_list = await result.data()

        return [record["archiveId"] for record in record_list]

    async def _mark_deletion_relationship_list(
        self,
        tx: AsyncManagedTransaction,
        deletion_id: str,
        relationship_list: list[dict[str, Any]],
        keep_node_list: list[str],
    ) -> list[dict[str, Any]]:
        query = """
        UNWIND $relationshipIdList AS relationshipId

        MATCH ()-[relationship:CONTAINS]->()
        WHERE elementId(relationship) = relationshipId

        WITH relationship
        WHERE relationship.deletedAt IS NULL
            AND (
                relationship.deletionId IS NULL
                OR relationship.deletionId = $deletionId
            )
            AND NOT (
                coalesce(startNode(relationship).id, "")
                IN $keepNodeList
            )

        WITH relationship, startNode(relationship) AS parent
        SET parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
        SET
            relationship.deletionId = $deletionId,
            relationship.deletedAt = coalesce(
                relationship.deletedAt,
                datetime()
            )

        RETURN
            elementId(relationship) AS relationshipId,
            startNode(relationship).id AS startArchiveId,
            endNode(relationship).id AS endArchiveId
        """

        parameters = {
            "deletionId": deletion_id,
            "relationshipIdList": [
                item["relationshipId"] for item in relationship_list
            ],
            "keepNodeList": keep_node_list,
        }

        result = await tx.run(query, parameters)
        return await result.data()
