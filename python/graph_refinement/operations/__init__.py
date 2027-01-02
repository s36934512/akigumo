from typing import Final

from ..core.operation import BaseOperation
from .archive import (
    ArchiveContent,
    ArchiveCover,
    ArchiveCreate,
    ArchiveDelete,
    ArchivePlacement,
    ArchivePurgePlan,
    ArchiveRestore,
)
from .concept import (
    ConceptAssociationOperation,
    ConceptCreateOperation,
    ConceptDeleteOperation,
    ConceptEquivalenceOperation,
    ConceptPairOperation,
)
from .entity_state import ArchiveEditOperation, ConceptEditOperation
from .publish import GraphPublish

OPERATION_TYPES: Final[tuple[type[BaseOperation], ...]] = (
    # Archive
    ArchiveCreate,
    ArchiveEditOperation,
    ArchivePlacement,
    ArchiveDelete,
    ArchiveRestore,
    ArchivePurgePlan,
    ArchiveContent,
    ArchiveCover,
    # Concept
    ConceptCreateOperation,
    ConceptEditOperation,
    ConceptDeleteOperation,
    ConceptAssociationOperation,
    ConceptPairOperation,
    ConceptEquivalenceOperation,
    # Publication
    GraphPublish,
)

__all__ = ["OPERATION_TYPES"]
