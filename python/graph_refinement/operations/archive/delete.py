from ...core.context import ExecutionContext, OperationResult, check_id
from ...core.errors import Code, require
from ...core.operation import BaseOperation
from ...structure import ClosePlacement, StructureMutation, StructureMutationPlan
from ..inputs import ids, rows
from .common import apply_structure


class ArchiveDelete(BaseOperation):
    operation = "ARCHIVE_DELETE"
    version = "1.0.0"
    REQUIRED_FIELDS = ("action", "deletionId")

    async def execute(self, context: ExecutionContext) -> OperationResult:
        payload = context.request.payload
        deletion_id = check_id(payload["deletionId"])
        mutation = StructureMutation(context.graph)
        plan = StructureMutationPlan()

        if payload["action"] == "MOVE_TO_TRASH":
            archive_id_set = set(ids(payload.get("archiveIdList")))
            plan.placement_plan = await mutation.trash.move_to_trash(
                archive_id_set, deletion_id
            )
        else:
            require(payload["action"] == "REMOVE_FROM_PARENT", Code.INVALID_OPERATION)
            plan.placement_plan.closings = [
                ClosePlacement(
                    placement_id=check_id(item.get("placementId")),
                    expected_version_id=check_id(item.get("expectedVersionId")),
                    deletion_id=deletion_id,
                )
                for item in rows(payload.get("itemList"))
            ]

        return await apply_structure(context, plan, mutation=mutation)
