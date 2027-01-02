from ...core.context import ExecutionContext, OperationResult, Row, check_id
from ...core.errors import Code, require
from ...core.operation import BaseOperation
from ...structure import (
    Content,
    ContentChange,
    RemoveContentVersion,
    StructureMutationPlan,
)
from ..inputs import field, obj, rows
from .common import apply_structure


def _parse_content_change(item: Row, archive_id: str, action: str) -> ContentChange:
    if action == "RESTORE":
        # Explicit null means that the container currently has no displayed file.
        require("expectedVersionId" in item, Code.CONTENT_VERSION_CONFLICT)
        return ContentChange(
            archive_id=archive_id,
            expected_version_id=item["expectedVersionId"],
            restore_version_id=check_id(item.get("versionId")),
        )

    require(action in ("INITIAL", "REPLACE"), Code.INVALID_OPERATION)
    expected_version_id = (
        check_id(item.get("expectedVersionId")) if action == "REPLACE" else None
    )
    return ContentChange(
        archive_id=archive_id,
        content=Content.from_publish(obj(field(item, "content"))),
        expected_version_id=expected_version_id,
    )


def _compile_content_item(plan: StructureMutationPlan, item: Row) -> None:
    action = field(item, "action")
    archive_id = check_id(item.get("archiveId"))

    if action == "REMOVE_HISTORY":
        plan.content_removals.append(
            RemoveContentVersion(archive_id, check_id(item.get("versionId")))
        )
    elif action == "REMOVE_CURRENT":
        plan.content_clears.append(
            RemoveContentVersion(archive_id, check_id(item.get("expectedVersionId")))
        )
    else:
        plan.content_changes.append(_parse_content_change(item, archive_id, action))


class ArchiveContent(BaseOperation):
    operation = "ARCHIVE_CONTENT"
    version = "1.0.0"
    REQUIRED_FIELDS = ("itemList",)

    async def execute(self, context: ExecutionContext) -> OperationResult:
        plan = StructureMutationPlan()
        for item in rows(context.request.payload["itemList"]):
            _compile_content_item(plan, item)

        return await apply_structure(context, plan)
