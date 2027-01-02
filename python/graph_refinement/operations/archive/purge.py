from ...core.context import ExecutionContext, OperationResult
from ...core.errors import Code, require
from ...core.operation import BaseOperation
from ...structure import plan_purge
from ..inputs import ids


class ArchivePurgePlan(BaseOperation):
    """Preview the purge scope without deleting archives or resources."""

    operation = "ARCHIVE_PURGE_PLAN"
    version = "1.0.0"
    REQUIRED_FIELDS = ("action",)

    async def execute(self, context: ExecutionContext) -> OperationResult:
        payload = context.request.payload
        action = payload["action"]
        require(action in ("PERMANENT_DELETE", "EMPTY_TRASH"), Code.INVALID_OPERATION)

        # Only an explicit EMPTY_TRASH request selects every trash item.
        item_set = (
            None
            if action == "EMPTY_TRASH"
            else set(ids(payload.get("trashItemIdList")))
        )
        scope = await plan_purge(context.graph, item_set)
        return OperationResult(records=[scope.as_dict()])
