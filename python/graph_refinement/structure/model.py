from dataclasses import dataclass, field
from itertools import chain
from typing import Literal

from ..core.context import Row, check_id, new_id
from ..core.errors import Code, require


@dataclass(frozen=True, slots=True)
class ArchiveParent:
    """None identifies the unique Root. A UUID identifies an Archive."""

    archive_id: str | None = None

    def __post_init__(self) -> None:
        if self.archive_id is not None:
            check_id(self.archive_id, Code.INVALID_PARENT)

    @property
    def is_root(self) -> bool:
        return self.archive_id is None

    def as_dict(self) -> Row:
        if self.is_root:
            return {"type": "ROOT"}

        return {
            "type": "ARCHIVE",
            "archiveId": self.archive_id,
        }


ROOT = ArchiveParent()


@dataclass(frozen=True, slots=True)
class Position:
    mode: Literal["FIRST", "LAST", "BEFORE", "AFTER"]
    anchor_placement_id: str | None = None

    def __post_init__(self) -> None:
        if self.mode in ("FIRST", "LAST"):
            require(
                self.anchor_placement_id is None,
                Code.INVALID_PLACEMENT_POSITION,
            )
            return

        require(
            self.mode in ("BEFORE", "AFTER") and self.anchor_placement_id is not None,
            Code.INVALID_PLACEMENT_POSITION,
        )

        if self.anchor_placement_id is not None:
            check_id(
                self.anchor_placement_id,
                Code.INVALID_PLACEMENT_POSITION,
            )


@dataclass(frozen=True, slots=True)
class Placement:
    placement_id: str
    parent: ArchiveParent
    archive_id: str
    position: str
    version_id: str
    valid_from_revision: int

    @property
    def version(self) -> Row:
        return {
            "versionId": self.version_id,
            "validFromRevision": self.valid_from_revision,
        }

    def as_dict(self) -> Row:
        return {
            "placementId": self.placement_id,
            "archiveId": self.archive_id,
            "parent": self.parent.as_dict(),
            "position": self.position,
            "versionId": self.version_id,
        }


@dataclass(frozen=True, slots=True)
class OpenPlacement:
    parent: ArchiveParent
    archive_id: str
    position: str | Position = Position("LAST")
    placement_id: str = field(default_factory=new_id)
    restore_version_id: str | None = None

    def __post_init__(self) -> None:
        require(
            isinstance(self.parent, ArchiveParent),
            Code.INVALID_PARENT,
        )

        check_id(self.archive_id)
        check_id(self.placement_id)

        require(
            isinstance(self.position, Position)
            or (isinstance(self.position, str) and bool(self.position.strip())),
            Code.INVALID_PLACEMENT_POSITION,
        )

        if self.restore_version_id is not None:
            check_id(
                self.restore_version_id,
                Code.RESTORE_CONFLICT,
            )


@dataclass(frozen=True, slots=True)
class ClosePlacement:
    """Close a placement with an optional deletion intent."""

    placement_id: str
    expected_version_id: str
    deletion_id: str | None = None
    extract: bool = False

    def __post_init__(self) -> None:
        check_id(self.placement_id)
        check_id(self.expected_version_id)

        if self.deletion_id is not None:
            check_id(self.deletion_id)


@dataclass(slots=True)
class PlacementPlan:
    openings: list[OpenPlacement] = field(default_factory=list)
    closings: list[ClosePlacement] = field(default_factory=list)


@dataclass(slots=True)
class PlacementChanges:
    opened: list[Placement] = field(default_factory=list)
    closed: list[Placement] = field(default_factory=list)

    deletion_map: dict[str, str] = field(default_factory=dict)
    deleted_placement_map: dict[str, str] = field(default_factory=dict)

    restored_list: list[Row] = field(default_factory=list)
    strict_set: set[str] = field(default_factory=set)

    @property
    def child_set(self) -> set[str]:
        return {placement.archive_id for placement in chain(self.opened, self.closed)}

    @property
    def topology_set(self) -> set[str]:
        """Return archives whose placement topology has changed."""
        opened = {
            (
                placement.placement_id,
                placement.parent,
                placement.archive_id,
            )
            for placement in self.opened
        }

        closed = {
            (
                placement.placement_id,
                placement.parent,
                placement.archive_id,
            )
            for placement in self.closed
        }

        return {archive_id for _, _, archive_id in opened ^ closed}

    @property
    def parent_set(self) -> set[str]:
        return {
            placement.parent.archive_id
            for placement in chain(self.opened, self.closed)
            if placement.parent.archive_id is not None
        }
