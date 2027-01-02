from ...core.context import ExecutionContext, OperationResult
from ...core.operation import BaseOperation
from ...structure import StructureMutationPlan
from .common import apply_structure
from .inputs import cover


class ArchiveCover(BaseOperation):
    operation = "ARCHIVE_COVER"
    version = "1.0.0"
    REQUIRED_FIELDS = ("archiveId", "orderedContainerIdList")

    async def execute(self, context: ExecutionContext) -> OperationResult:
        change = cover(context.request.payload)
        plan = StructureMutationPlan(cover_changes=[change])
        return await apply_structure(context, plan)
