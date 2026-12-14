from typing import Any, ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation


class ArchiveRestoreOperation(BaseOperation):
    operation: ClassVar[str] = "ARCHIVE_RESTORE"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = (
        "deletionId",
        "parent",
        "excludedArchiveIdList",
    )

    def validate(self, payload: dict[str, Any]) -> None:
        self.validate_batch(payload)

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        item_list = context.request.payload["itemList"]

        result_list = []

        for item in item_list:
            result = await self._restore_deletion(tx, item)
            result_list.append(result)

        return OperationResult(records=result_list)

    async def _restore_deletion(
        self,
        tx: AsyncManagedTransaction,
        item: dict[str, Any],
    ) -> dict[str, Any]:
        deletion_id = item["deletionId"]
        parent = item["parent"]
        excluded_archive_id_list = item["excludedArchiveIdList"]

        parameters: dict[str, Any] = {
            "deletionId": deletion_id,
            "excludedArchiveIdList": excluded_archive_id_list,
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

        if excluded_archive_id_list:
            excluded_relationship_query = """
                CALL (scopeRelationshipList) {
                    UNWIND $excludedArchiveIdList AS excludedArchiveId

                    MATCH (excluded:Archive {id: excludedArchiveId})

                    CALL (excluded, scopeRelationshipList) {
                        MATCH (source)-[entry:CONTAINS]->(excluded)
                        WHERE entry IN scopeRelationshipList

                        RETURN entry AS relationship

                        UNION

                        MATCH path = (excluded)-[:CONTAINS*1..]->(
                            descendant:Archive
                        )
                        WHERE ALL(
                            relationship IN relationships(path)
                            WHERE relationship IN scopeRelationshipList
                        )

                        UNWIND relationships(path) AS relationship

                        RETURN relationship
                    }

                    RETURN collect(DISTINCT relationship)
                        AS excludedRelationshipList
                }
            """
        else:
            excluded_relationship_query = """
                WITH *, [] AS excludedRelationshipList
            """

        query = f"""
            {parent_match}

            CALL (parent) {{
                MATCH (parent)-[entry:CONTAINS]->(selected:Archive)
                WHERE entry.deletionId = $deletionId
                AND entry.deletedAt IS NOT NULL

                CALL (selected, entry) {{
                    RETURN entry AS relationship

                    UNION

                    MATCH path = (selected)-[:CONTAINS*1..]->(
                        descendant:Archive
                    )
                    WHERE ALL(
                        relationship IN relationships(path)
                        WHERE relationship.deletionId = $deletionId
                        AND relationship.deletedAt IS NOT NULL
                    )

                    UNWIND relationships(path) AS relationship

                    RETURN relationship
                }}

                RETURN
                    selected.id AS selectedArchiveId,
                    collect(DISTINCT relationship) AS relationshipList
            }}

            WITH collect({{
                archiveId: selectedArchiveId,
                relationshipList: relationshipList
            }}) AS selectedRootList

            WITH
                selectedRootList,
                reduce(
                    relationshipList = [],
                    selectedRoot IN selectedRootList |
                    relationshipList + selectedRoot.relationshipList
                ) AS scopeRelationshipList

            WITH
                selectedRootList,
                scopeRelationshipList,
                [
                    relationship IN scopeRelationshipList |
                    endNode(relationship).id
                ] AS scopeArchiveIdList

            WITH
                selectedRootList,
                scopeRelationshipList,
                [
                    archiveId IN $excludedArchiveIdList
                    WHERE NOT archiveId IN scopeArchiveIdList
                ] AS invalidExcludedArchiveIdList

            {excluded_relationship_query}

            WITH
                selectedRootList,
                scopeRelationshipList,
                excludedRelationshipList,
                invalidExcludedArchiveIdList,
                CASE
                    WHEN size(invalidExcludedArchiveIdList) = 0
                    THEN [
                        relationship IN scopeRelationshipList
                        WHERE NOT relationship IN excludedRelationshipList
                    ]
                    ELSE []
                END AS restoreRelationshipList

            FOREACH (relationship IN restoreRelationshipList |
                FOREACH (owner IN [startNode(relationship)] |
                    SET owner._collectionRevision = coalesce(owner._collectionRevision, 1) + 1
                )
                REMOVE relationship.deletionId, relationship.deletedAt
            )

            WITH
                selectedRootList,
                invalidExcludedArchiveIdList,
                size(restoreRelationshipList) AS restoredRelationshipCount,
                [
                    selectedRoot IN selectedRootList
                    WHERE any(
                        relationship IN selectedRoot.relationshipList
                        WHERE relationship.deletionId = $deletionId
                        AND relationship.deletedAt IS NOT NULL
                    )
                    | selectedRoot.archiveId
                ] AS remainingArchiveIdList

            RETURN
                invalidExcludedArchiveIdList,
                restoredRelationshipCount,
                remainingArchiveIdList
        """
        result = await tx.run(query, parameters)
        record = await result.single()

        if record is None:
            raise ValueError("Invalid archive deletion parent")

        invalid_excluded_archive_id_list = record["invalidExcludedArchiveIdList"]

        if invalid_excluded_archive_id_list:
            raise ValueError(
                "Excluded archives are outside the deletion scope: "
                f"{invalid_excluded_archive_id_list}"
            )

        return {
            "deletionId": deletion_id,
            "restoredRelationshipCount": record["restoredRelationshipCount"],
            "remainingArchiveIdList": record["remainingArchiveIdList"],
        }
