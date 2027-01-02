from enum import StrEnum, auto, unique
from typing import Any


@unique
class Code(StrEnum):
    @staticmethod
    def _generate_next_value_(
        name: str,
        start: int,
        count: int,
        last_values: list[Any],
    ) -> str:
        # The worker and backend exchange uppercase error codes.
        return name

    # Archives and parents
    ARCHIVE_NOT_FOUND = auto()
    ARCHIVE_NOT_ACTIVE = auto()
    ARCHIVE_NOT_TRASHED = auto()
    PARENT_NOT_FOUND = auto()
    INVALID_PARENT = auto()
    PARENT_NOT_ACTIVE = auto()
    FILE_CONTAINER_CANNOT_CONTAIN = auto()

    # Placements and topology
    PLACEMENT_NOT_FOUND = auto()
    PLACEMENT_ALREADY_EXISTS = auto()
    PLACEMENT_VERSION_CONFLICT = auto()
    INVALID_PLACEMENT_POSITION = auto()
    SELF_CONTAINMENT = auto()
    CYCLE_DETECTED = auto()
    ORPHAN_ARCHIVE = auto()

    # Trash and restoration
    TRASH_ITEM_NOT_FOUND = auto()
    TRASH_ITEM_ALREADY_EXISTS = auto()
    INVALID_TRASH_SCOPE = auto()
    RESTORE_PARENT_NOT_FOUND = auto()
    RESTORE_PARENT_NOT_ACTIVE = auto()
    RESTORE_CONFLICT = auto()

    # Entity states
    ENTITY_STATE_CONFLICT = auto()
    CURRENT_STATE_NOT_FOUND = auto()
    MULTIPLE_CURRENT_STATES = auto()

    # Content and covers
    FILE_NOT_FOUND = auto()
    INVALID_CONTENT_TARGET = auto()
    CONTENT_VERSION_CONFLICT = auto()
    INVALID_COVER = auto()
    COVER_IN_USE = auto()
    COVER_ELIGIBILITY_REQUIRED = auto()

    # Operations and graph storage
    REVISION_CONFLICT = auto()
    OPERATION_CONFLICT = auto()
    GRAPH_INVARIANT_VIOLATION = auto()
    INVALID_OPERATION = auto()
    GRAPH_UNAVAILABLE = auto()
    GRAPH_STORAGE_ERROR = auto()


class GraphError(Exception):
    def __init__(self, code: Code, **details: Any) -> None:
        self.code = code
        self.details = details
        super().__init__(code.value)

    @property
    def retryable(self) -> bool:
        return self.code == Code.GRAPH_UNAVAILABLE

    def as_dict(self) -> dict[str, Any]:
        return {
            "code": self.code.value,
            "message": str(self),
            "retryable": self.retryable,
            "details": self.details.copy(),
        }


def require(
    condition: object,
    code: Code = Code.GRAPH_INVARIANT_VIOLATION,
    **details: Any,
) -> None:
    if not condition:
        raise GraphError(code, **details)
