"""Plan only. Recheck external ownership before releasing any resource."""

from dataclasses import dataclass, field

from ..content import ContentRepository
from ..core.context import GraphContext, Row
from ..core.errors import Code, GraphError, require
from ..entity_state import Entity, EntityStateManager
from .cover import CoverRepository
from .model import Placement
from .repository import PlacementRepository
from .trash import TrashRepository
from .visibility import Projection, VisibilityManager


@dataclass(slots=True)
class PurgeScope:
    trash_item_map: dict[str, Row]
    candidate_set: set[str]
    protected_set: set[str]
    purge_set: set[str]
    placement_list: list[Placement] = field(default_factory=list)
    cover_owner_set: set[str] = field(default_factory=set)
    statement_set: set[str] = field(default_factory=set)
    state_set: set[str] = field(default_factory=set)
    file_set: set[str] = field(default_factory=set)
    manifest_set: set[str] = field(default_factory=set)

    def as_dict(self) -> Row:
        return {
            "trashItemIdList": sorted(self.trash_item_map),
            "candidateArchiveIdList": sorted(self.candidate_set),
            "protectedArchiveIdList": sorted(self.protected_set),
            "purgeCandidateArchiveIdList": sorted(self.purge_set),
            "placementList": [placement.as_dict() for placement in self.placement_list],
            "affectedCoverArchiveIdList": sorted(self.cover_owner_set),
            "candidateStatementIdList": sorted(self.statement_set),
            "candidateEntityStateIdList": sorted(self.state_set),
            "candidateFileIdList": sorted(self.file_set),
            "candidateResourceManifestIdList": sorted(self.manifest_set),
        }


def _select_purge_scope(item_map: dict[str, Row], projection: Projection) -> PurgeScope:
    for item_id, item in item_map.items():
        archive_id = item["archiveId"]
        node = projection.archive_map.get(archive_id)
        require(
            archive_id in projection.scope
            and node is not None
            and node.trashed
            and node.trash_item_id == item_id
            and projection.visibility_map[archive_id].count == 0,
            Code.INVALID_TRASH_SCOPE,
            archiveId=archive_id,
            trashItemId=item_id,
        )

    # Validate persisted visibility before simulating removal of the selected roots.
    mismatch_list = projection.inconsistent_ids()
    if mismatch_list:
        raise GraphError(Code.INVALID_TRASH_SCOPE, archiveId=mismatch_list[0])

    candidate_set = projection.scope.copy()
    projection.calculate(frozenset(item_map))
    purge_set = {
        archive_id
        for archive_id in candidate_set
        if projection.visibility_map[archive_id].orphan
    }

    return PurgeScope(
        trash_item_map=item_map,
        candidate_set=candidate_set,
        protected_set=candidate_set - purge_set,
        purge_set=purge_set,
    )


async def _collect_placements(ctx: GraphContext, scope: PurgeScope) -> list[Placement]:
    # Include outgoing edges to protected children and incoming edges from outside.
    placement_list = await PlacementRepository(ctx).parents(scope.candidate_set)
    return [
        placement
        for placement in placement_list
        if placement.parent.archive_id in scope.purge_set
        or placement.archive_id in scope.purge_set
    ]


async def _collect_statement_ids(ctx: GraphContext, purge_set: set[str]) -> set[str]:
    row_list = await ctx.read(
        """
        UNWIND $ids AS id
        MATCH (:Archive {id: id})-[:WITH]->(s:Statement)
        WHERE NOT EXISTS {
            MATCH (owner)-[:WITH]->(s)
            WHERE NOT owner:Archive
                OR owner.id IS NULL
                OR NOT (owner.id IN $ids)
        }
        RETURN DISTINCT s.id AS id
        """,
        ids=sorted(purge_set),
    )
    return {row["id"] for row in row_list}


async def plan_purge(ctx: GraphContext, item_set: set[str] | None) -> PurgeScope:
    """None selects all current trash items. An empty set selects nothing."""
    item_map = await TrashRepository(ctx).items(item_set)
    if not item_map:
        return PurgeScope(
            trash_item_map={}, candidate_set=set(), protected_set=set(), purge_set=set()
        )

    direct_set = {item["archiveId"] for item in item_map.values()}
    projection = await VisibilityManager(ctx).recalculate(direct_set)
    scope = _select_purge_scope(item_map, projection)
    if not scope.purge_set:
        return scope

    scope.placement_list = await _collect_placements(ctx, scope)
    scope.cover_owner_set = await CoverRepository(ctx).owners(scope.purge_set)
    scope.statement_set = await _collect_statement_ids(ctx, scope.purge_set)

    entity_set = {Entity(archive_id) for archive_id in scope.purge_set}
    scope.state_set = await EntityStateManager(ctx).collect_state_references(entity_set)
    scope.file_set, scope.manifest_set = await ContentRepository(ctx).references(
        scope.purge_set
    )
    return scope
