from dataclasses import dataclass, field

from ..content import ContentChange, RemoveContentVersion
from ..core.context import check_id
from ..core.errors import Code, require
from ..entity_state import StateChange
from .cover import CoverChange, CoverPolicy
from .model import PlacementPlan
from .trash import CloseTrashItem, OpenTrashItem


@dataclass(frozen=True, slots=True)
class NewArchive:
    archive_id: str
    file_container: bool = False
    created_at: str | None = None

    def __post_init__(self) -> None:
        check_id(self.archive_id)
        require(
            isinstance(self.file_container, bool),
            Code.INVALID_OPERATION,
            archiveId=self.archive_id,
        )

        # Neo4j parses the timestamp. None uses the transaction timestamp.
        if self.created_at is not None:
            require(
                isinstance(self.created_at, str) and bool(self.created_at.strip()),
                Code.INVALID_OPERATION,
                archiveId=self.archive_id,
            )


@dataclass(slots=True)
class StructureMutationPlan:
    """Collect mutation requests until StructureMutation applies the completed plan."""

    new_archive_list: list[NewArchive] = field(default_factory=list)
    placement_plan: PlacementPlan = field(default_factory=PlacementPlan)

    trash_openings: list[OpenTrashItem] = field(default_factory=list)
    trash_closings: list[CloseTrashItem] = field(default_factory=list)

    # Only explicit restore targets belong here. Descendants may reactivate by inheritance.
    restore_descendant_set: set[str] = field(default_factory=set)

    state_changes: list[StateChange] = field(default_factory=list)
    content_changes: list[ContentChange] = field(default_factory=list)
    content_clears: list[RemoveContentVersion] = field(default_factory=list)
    content_removals: list[RemoveContentVersion] = field(default_factory=list)

    cover_changes: list[CoverChange] = field(default_factory=list)
    cover_policy: CoverPolicy = field(default_factory=CoverPolicy)

    # Additional archives to validate and include in search synchronization.
    affected_archive_ids: set[str] = field(default_factory=set)
