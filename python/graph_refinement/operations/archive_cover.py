from typing import Any, ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation


class ArchiveCoverOperation(BaseOperation):
    operation: ClassVar[str] = "ARCHIVE_COVER"
    REQUIRED_FIELDS: ClassVar[tuple[str, ...]] = ("archiveId", "orderedContainerIdList")

    def validate(self, payload: dict[str, Any]) -> None:
        super().validate(payload)
        id_list = payload["orderedContainerIdList"]
        if not isinstance(id_list, list) or any(
            not isinstance(item, str) or not item for item in id_list
        ):
            raise ValueError("Invalid cover list")
        if len(set(id_list)) != len(id_list):
            raise ValueError("Duplicate cover")

    async def execute(
        self, context: ExecutionContext, tx: AsyncManagedTransaction
    ) -> OperationResult:
        # The pipeline holds the data revision lock for this transaction.
        # Recheck reachability after queueing, before replacing any edges.
        result = await tx.run(
            """
            MATCH (owner:Archive {id:$archiveId})
            WHERE owner:Work OR owner:Collection OR owner:Series
            WITH owner, $orderedContainerIdList AS idList
            WHERE all(id IN idList WHERE EXISTS {
                MATCH path=(owner)-[:CONTAINS*1..]->(target:Archive:FileContainer)
                WHERE target.id = id AND all(r IN relationships(path) WHERE r.deletedAt IS NULL)
            })
            SET owner._coverInitialized = true
            OPTIONAL MATCH (owner)-[old:COVER]->()
            DELETE old
            WITH DISTINCT owner, idList
            CALL (owner, idList) {
                UNWIND range(0, size(idList)-1) AS idx
                MATCH (target:Archive:FileContainer {id:idList[idx]})
                CREATE (owner)-[:COVER {position:idx}]->(target)
                RETURN count(*) AS written
            }
            RETURN owner.id AS archiveId, written
            """,
            **context.request.payload,
        )
        record = await result.single()
        if not record or record["written"] != len(context.request.payload["orderedContainerIdList"]):
            raise ValueError("Invalid cover target")
        return OperationResult(records=[record.data()])
