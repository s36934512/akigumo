from dataclasses import dataclass
from dataclasses import field as data_field

from ...core.context import GraphContext, Row, check_id
from ...core.errors import Code, GraphError, require
from ...structure import ArchiveParent, Placement
from ...structure.repository import read_archives
from ..inputs import field, obj, rows


def index_children(placement_list: list[Placement]) -> dict[str, Placement]:
    child_map = {placement.archive_id: placement for placement in placement_list}
    require(len(child_map) == len(placement_list), Code.PLACEMENT_VERSION_CONFLICT)
    return child_map


@dataclass(slots=True)
class Publication:
    target: ArchiveParent
    container: bool
    current: dict[str, Placement]
    planned: set[str]
    expected: set[str] = data_field(default_factory=set)
    revisions: dict[str, str] = data_field(default_factory=dict)
    complete: bool = False

    async def verify(self, ctx: GraphContext, conditions: list[Row]) -> None:
        existing: set[str] = set()
        if self.target.archive_id is not None:
            existing.add(self.target.archive_id)

        for condition in conditions:
            kind = field(condition, "type")
            if kind == "ARCHIVE_EXISTS":
                existing.add(check_id(condition.get("archiveId")))
            elif kind == "EXPECTED_CONTENT_VERSION":
                archive_id = check_id(condition.get("archiveId"))
                require(archive_id not in self.revisions, Code.CONTENT_VERSION_CONFLICT)
                revision = field(condition, "validFromRevision")
                require(
                    isinstance(revision, str) and bool(revision),
                    Code.CONTENT_VERSION_CONFLICT,
                    archiveId=archive_id,
                )
                self.revisions[archive_id] = revision
            elif kind in ("EXPECTED_CONTAINMENT", "EXPECTED_CHILDREN"):
                ref = obj(condition.get("parentRef"))
                require(
                    (ref.get("type") == "ROOT" and self.target.is_root)
                    or (
                        ref.get("type") == "EXISTING"
                        and check_id(ref.get("archiveId")) == self.target.archive_id
                    ),
                    Code.INVALID_PARENT,
                )
                if kind == "EXPECTED_CHILDREN":
                    children = rows(condition.get("childList"), empty=True)
                    snapshot = {
                        check_id(i.get("archiveId")): check_id(i.get("placementId"))
                        for i in children
                    }
                    require(
                        len(snapshot) == len(children)
                        and snapshot
                        == {k: v.placement_id for k, v in self.current.items()},
                        Code.PLACEMENT_VERSION_CONFLICT,
                    )
                    self.complete = True
                else:
                    archive_id = check_id(condition.get("childArchiveId"))
                    require(
                        archive_id in self.current
                        and self.current[archive_id].placement_id
                        == condition.get("placementId"),
                        Code.PLACEMENT_VERSION_CONFLICT,
                        archiveId=archive_id,
                    )
                    self.expected.add(archive_id)
            elif kind == "FILE_AVAILABLE":
                # Availability is verified in PostgreSQL.
                check_id(condition.get("fileId"))
            else:
                raise GraphError(Code.INVALID_OPERATION)

        archive_map = await read_archives(ctx, existing)
        for archive_id in sorted(existing):
            require(
                archive_id in archive_map, Code.ARCHIVE_NOT_FOUND, archiveId=archive_id
            )
            require(
                not archive_map[archive_id].trashed,
                Code.ARCHIVE_NOT_ACTIVE,
                archiveId=archive_id,
            )
            if archive_id == self.target.archive_id:
                require(
                    archive_map[archive_id].container == self.container,
                    Code.INVALID_PARENT,
                )

    def existing(self, archive_id: str) -> Placement:
        require(
            archive_id in self.expected and archive_id in self.current,
            Code.PLACEMENT_VERSION_CONFLICT,
            archiveId=archive_id,
        )
        return self.current[archive_id]
