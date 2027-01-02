from ...core.context import Row, check_id
from ...core.errors import Code, GraphError, require
from ...core.idempotency import previous_result
from ...structure import (
    Content,
    ContentChange,
    StructureMutation,
    StructureMutationPlan,
)
from ..inputs import obj
from .snapshot import Publication, index_children


def _previous_revision(receipt: Row, archive_id: str, placement_id: str | None) -> str:
    record_list = receipt.get("records")
    if (
        not isinstance(record_list, list)
        or len(record_list) != 1
        or not isinstance(record_list[0], dict)
    ):
        raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, archiveId=archive_id)

    version_list = record_list[0].get("contentVersionList")
    if not isinstance(version_list, list):
        raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, archiveId=archive_id)

    revision_list: list[str] = []
    for version in version_list:
        if not isinstance(version, dict) or "placementId" not in version:
            raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, archiveId=archive_id)
        if (
            version.get("archiveId") == archive_id
            and version["placementId"] == placement_id
        ):
            revision = version.get("validFromRevision")
            if not isinstance(revision, str) or not revision:
                raise GraphError(Code.GRAPH_INVARIANT_VIOLATION, archiveId=archive_id)
            revision_list.append(revision)

    require(
        len(revision_list) == 1, Code.CONTENT_VERSION_CONFLICT, archiveId=archive_id
    )
    return revision_list[0]


async def compile_content(
    snapshot: Publication,
    mutation: StructureMutation,
    plan: StructureMutationPlan,
    updates: list[Row],
) -> None:
    # The backend compiler splits successive versions into dependent transactions.
    require(len(updates) <= 1, Code.INVALID_OPERATION)
    for update in updates:
        archive_id = check_id(update.get("archiveId"))
        expected = snapshot.revisions.get(archive_id)
        if snapshot.container:
            require(
                archive_id == snapshot.target.archive_id, Code.INVALID_CONTENT_TARGET
            )
            placement_id = None
        else:
            placement_id = snapshot.existing(archive_id).placement_id

        previous = update.get("previousPublishOperationId")
        if previous is not None:
            receipt = await previous_result(
                mutation.ctx, check_id(previous), "UPLOAD_PUBLISH"
            )
            require(
                expected is None, Code.CONTENT_VERSION_CONFLICT, archiveId=archive_id
            )
            expected = _previous_revision(receipt, archive_id, placement_id)

        current = await mutation.content.get_current_content(archive_id)
        if not current or expected != str(current["validFromRevision"]):
            raise GraphError(Code.CONTENT_VERSION_CONFLICT, archiveId=archive_id)
        content = Content.from_publish(obj(update.get("content")))
        if any(current.get(key) != value for key, value in content.as_dict().items()):
            plan.content_changes.append(
                ContentChange(archive_id, content, current["versionId"])
            )


async def content_versions(
    snapshot: Publication, mutation: StructureMutation, updates: list[Row]
) -> list[Row]:
    if not updates:
        return []

    final_map = index_children(await mutation.placement.get_children(snapshot.target))
    version_list: list[Row] = []
    for update in updates:
        archive_id = update["archiveId"]
        current_content = await mutation.content.get_current_content(archive_id)
        if current_content is None:
            raise GraphError(Code.CONTENT_VERSION_CONFLICT)
        placement = final_map.get(archive_id)
        version_list.append(
            {
                "archiveId": archive_id,
                "placementId": placement.placement_id
                if placement is not None
                else None,
                "validFromRevision": str(current_content["validFromRevision"]),
            }
        )
    return version_list
