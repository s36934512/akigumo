from dataclasses import dataclass, field
from operator import itemgetter

from ..core.context import Row
from .model import Placement, PlacementChanges
from .trash import TrashChanges
from .visibility import VisibilityChanges


def _placement_sort_key(item: Placement) -> tuple[str, str, str]:
    return item.parent.archive_id or "", item.position, item.placement_id


@dataclass(slots=True)
class MutationResult:
    placements: PlacementChanges
    trash: TrashChanges
    visibility: VisibilityChanges
    cover_set: set[str]
    search_set: set[str]
    state_list: list[Row]
    content_list: list[Row]
    removal_list: list[Row]
    purged_set: set[str] = field(default_factory=set)
    candidate_state_set: set[str] = field(default_factory=set)
    candidate_file_set: set[str] = field(default_factory=set)
    candidate_manifest_set: set[str] = field(default_factory=set)

    def _serialize_closed_placements(self) -> list[Row]:
        closed_list: list[Row] = []
        deletion_map = self.placements.deleted_placement_map

        for placement in sorted(self.placements.closed, key=_placement_sort_key):
            row = placement.as_dict()
            if placement.placement_id in deletion_map:
                row["deletionId"] = deletion_map[placement.placement_id]
            closed_list.append(row)

        return closed_list

    def as_dict(self) -> Row:
        file_id_set = self.candidate_file_set.copy()
        manifest_id_set = self.candidate_manifest_set.copy()

        for removal in self.removal_list:
            file_id_set.add(removal["fileId"])
            manifest_id = removal["manifestId"]
            if manifest_id:
                manifest_id_set.add(manifest_id)

        return {
            "openedPlacementList": [
                placement.as_dict()
                for placement in sorted(self.placements.opened, key=_placement_sort_key)
            ],
            "closedPlacementList": self._serialize_closed_placements(),
            "restoredPlacementList": sorted(
                self.placements.restored_list, key=itemgetter("placementId")
            ),
            "createdTrashItemList": sorted(
                self.trash.created_list, key=itemgetter("archiveId")
            ),
            "resolvedTrashItemList": sorted(
                self.trash.resolved_list, key=itemgetter("trashItemId")
            ),
            "activatedArchiveIdList": sorted(self.visibility.activated_set),
            "trashedArchiveIdList": sorted(self.visibility.trashed_set),
            "purgedArchiveIdList": sorted(self.purged_set),
            "affectedCoverArchiveIdList": sorted(self.cover_set),
            "affectedSearchArchiveIdList": sorted(self.search_set),
            "candidateEntityStateIdList": sorted(self.candidate_state_set),
            "candidateFileIdList": sorted(file_id_set),
            "candidateResourceManifestIdList": sorted(manifest_id_set),
            "stateChanges": sorted(
                self.state_list, key=itemgetter("entityType", "entityId")
            ),
            "contentChanges": sorted(self.content_list, key=itemgetter("archiveId")),
            "removedContentVersionList": sorted(
                self.removal_list, key=itemgetter("versionId")
            ),
        }
