from typing import Any, ClassVar

from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation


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
