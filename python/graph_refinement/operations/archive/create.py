from ...core.context import ExecutionContext, OperationResult
from ...core.operation import BaseOperation
from ...structure import StructureMutation, StructureMutationPlan
from ..inputs import rows
from .common import apply_structure
from .inputs import define_archive, parent, position


class ArchiveCreate(BaseOperation):
    operation = "ARCHIVE_CREATE"
    version = "1.0.0"
    REQUIRED_FIELDS = ("archiveId", "stateId", "name", "stateCreatedAt", "parentList")

    async def execute(self, context: ExecutionContext) -> OperationResult:
        payload = context.request.payload
        mutation = StructureMutation(context.graph)
        plan = StructureMutationPlan()
        archive_id = define_archive(plan, payload)

        for target in rows(payload["parentList"]):
            mutation.placement.create(
                plan.placement_plan, parent(target), archive_id, position(target)
            )

        result = await apply_structure(context, plan, mutation=mutation)
        result.records[0]["archiveId"] = archive_id
        return result
