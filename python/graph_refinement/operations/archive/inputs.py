from ...core.context import Row, check_id
from ...core.errors import Code, require
from ...structure import (
    ROOT,
    ArchiveParent,
    Content,
    ContentChange,
    CoverChange,
    CoverPolicy,
    Entity,
    NewArchive,
    Position,
    StateChange,
    StructureMutationPlan,
)
from ..inputs import field, ids, obj


def parent(value: object) -> ArchiveParent:
    item = obj(value)
    parent_type = item.get("type")

    if parent_type == "ROOT":
        require(
            "archiveId" not in item,
            Code.INVALID_PARENT,
        )
        return ROOT

    require(
        parent_type == "ARCHIVE",
        Code.INVALID_PARENT,
    )

    return ArchiveParent(
        archive_id=check_id(
            item.get("archiveId"),
            Code.INVALID_PARENT,
        )
    )


def position(item: Row) -> str | Position:
    value = item.get("position", {"type": "LAST"})

    if isinstance(value, str):
        require(
            bool(value.strip()),
            Code.INVALID_PLACEMENT_POSITION,
        )
        return value

    spec = obj(value)

    return Position(
        mode=field(spec, "type"),
        anchor_placement_id=spec.get("anchorPlacementId"),
    )


def policy(payload: Row) -> CoverPolicy:
    image_id_list = payload.get("imageFileIdList")

    image_file_set = (
        None if image_id_list is None else frozenset(ids(image_id_list, empty=True))
    )

    return CoverPolicy(
        image_file_set=image_file_set,
        on_invalid=payload.get("onInvalidCover", "REJECT"),
    )


def cover(item: Row) -> CoverChange:
    expected = item.get("expectedVersionIdList")

    expected_version_list = (
        None if expected is None else tuple(ids(expected, empty=True))
    )

    return CoverChange(
        archive_id=check_id(item.get("archiveId")),
        target_list=tuple(
            ids(
                item.get("orderedContainerIdList"),
                empty=True,
            )
        ),
        expected_version_list=expected_version_list,
    )


def define_archive(
    plan: StructureMutationPlan,
    item: Row,
) -> str:
    archive_id = check_id(item.get("archiveId"))
    archive_type = item.get("type", "ARCHIVE")

    require(
        archive_type in ("ARCHIVE", "FILE_CONTAINER"),
        Code.INVALID_OPERATION,
        archiveId=archive_id,
    )

    is_file_container = archive_type == "FILE_CONTAINER"

    archive = NewArchive(
        archive_id=archive_id,
        file_container=is_file_container,
        created_at=item.get("createdAt"),
    )

    state_change = StateChange(
        entity=Entity(archive_id),
        state_id=check_id(item.get("stateId")),
        name=field(item, "name"),
        created_at=field(item, "stateCreatedAt"),
    )

    content_change: ContentChange | None = None
    cover_change: CoverChange | None = None

    if "content" in item:
        require(
            is_file_container,
            Code.INVALID_CONTENT_TARGET,
            archiveId=archive_id,
        )

        content_change = ContentChange(
            archive_id=archive_id,
            content=Content.from_publish(obj(item["content"])),
        )

    if "orderedContainerIdList" in item:
        require(
            not is_file_container,
            Code.INVALID_COVER,
            archiveId=archive_id,
        )

        cover_change = cover(item)

    plan.new_archive_list.append(archive)
    plan.state_changes.append(state_change)

    if content_change is not None:
        plan.content_changes.append(content_change)

    if cover_change is not None:
        plan.cover_changes.append(cover_change)

    return archive_id
