from dataclasses import dataclass, field

from ..core.context import GraphContext, Row, check_id, new_id
from ..core.errors import Code, require
from ..relationship import Relation, close_versions, new_version, validate_version
from .model import ClosePlacement, PlacementChanges, PlacementPlan
from .repository import PlacementRepository, read_ancestors
from .visibility import Projection, topological_order


@dataclass(frozen=True, slots=True)
class OpenTrashItem:
    archive_id: str
    deletion_id: str
    trash_item_id: str = field(default_factory=new_id)

    def __post_init__(self) -> None:
        check_id(self.archive_id)
        check_id(self.deletion_id)
        check_id(self.trash_item_id)


@dataclass(frozen=True, slots=True)
class CloseTrashItem:
    trash_item_id: str
    resolution: str
    expected_version_id: str | None = None

    def __post_init__(self) -> None:
        check_id(self.trash_item_id)
        if self.expected_version_id is not None:
            check_id(self.expected_version_id, Code.RESTORE_CONFLICT)
        require(
            isinstance(self.resolution, str) and bool(self.resolution.strip()),
            Code.RESTORE_CONFLICT,
            trashItemId=self.trash_item_id,
        )


@dataclass(slots=True)
class TrashChanges:
    created_list: list[Row] = field(default_factory=list)
    resolved_list: list[Row] = field(default_factory=list)


class TrashRepository:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx

    async def items(self, item_set: set[str] | None = None) -> dict[str, Row]:
        if item_set is not None and not item_set:
            return {}

        row_list = await self.ctx.read(
            """
            MATCH (:TrashRoot {singletonKey: 'TRASH'})-[r:TRASHED]->(a:Archive)
            WHERE r.validToRevision IS NULL
                AND ($ids IS NULL OR r.trashItemId IN $ids)
            RETURN a.id AS archiveId, properties(r) AS rel
            """,
            ids=sorted(item_set) if item_set is not None else None,
        )

        item_map: dict[str, Row] = {}
        for row in row_list:
            rel = row["rel"]
            validate_version(rel)
            item_id = check_id(rel.get("trashItemId"), Code.INVALID_TRASH_SCOPE)
            check_id(rel.get("deletionId"), Code.INVALID_TRASH_SCOPE)
            require(
                item_id not in item_map,
                Code.TRASH_ITEM_ALREADY_EXISTS,
                trashItemId=item_id,
            )
            item_map[item_id] = {**rel, "archiveId": check_id(row["archiveId"])}

        if item_set is not None:
            missing_set = item_set - item_map.keys()
            require(
                not missing_set,
                Code.TRASH_ITEM_NOT_FOUND,
                trashItemId=min(missing_set, default=None),
            )

        return item_map

    async def create(self, batch: list[Row]) -> None:
        if not batch:
            return

        await self.ctx.write(
            """
            UNWIND $batch AS item
            MATCH (t:TrashRoot {singletonKey: 'TRASH'}),
                  (a:Archive {id: item.archiveId})
            WHERE NOT EXISTS {
                MATCH (t)-[old:TRASHED]->(a)
                WHERE old.validToRevision IS NULL
            }
            AND NOT EXISTS {
                MATCH (t)-[:TRASHED {trashItemId: item.trashItemId}]->()
            }

            CREATE (t)-[r:TRASHED {
                trashItemId: item.trashItemId,
                deletionId: item.deletionId,
                versionId: item.versionId,
                deletedAt: $timestamp,
                validFromRevision: $revision
            }]->(a)
            RETURN count(r)
            """,
            batch,
            Code.TRASH_ITEM_ALREADY_EXISTS,
        )


class TrashManager:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx
        self.repo = TrashRepository(ctx)

    async def move_to_trash(
        self, archive_set: set[str], deletion_id: str
    ) -> PlacementPlan:
        """Remove active placements of the topmost selected archives only."""
        check_id(deletion_id)
        archive_map = await read_ancestors(self.ctx, archive_set)
        covered_set: set[str] = set()

        # A shared descendant keeps placements outside the selected subtrees.
        for archive_id in topological_order(archive_map):
            node = archive_map[archive_id]
            if archive_id in archive_set:
                require(not node.trashed, Code.ARCHIVE_NOT_ACTIVE, archiveId=archive_id)
            if not node.parent_set.isdisjoint(
                covered_set
            ) or not node.parent_set.isdisjoint(archive_set):
                covered_set.add(archive_id)

        direct_set = archive_set - covered_set
        placement_list = await PlacementRepository(self.ctx).parents(direct_set)
        plan = PlacementPlan()

        for placement in placement_list:
            parent_id = placement.parent.archive_id
            if parent_id is None or not archive_map[parent_id].trashed:
                plan.closings.append(
                    ClosePlacement(
                        placement_id=placement.placement_id,
                        expected_version_id=placement.version_id,
                        deletion_id=deletion_id,
                    )
                )
        return plan

    async def apply(
        self,
        projection: Projection,
        placements: PlacementChanges,
        openings: list[OpenTrashItem],
        closings: list[CloseTrashItem],
        item_map: dict[str, Row],
    ) -> TrashChanges:
        """Apply trash membership inside the caller's graph transaction."""
        for archive_id in sorted(placements.strict_set):
            final = projection.visibility_map[archive_id]
            require(
                final.count > 0,
                Code.ORPHAN_ARCHIVE if final.orphan else Code.ARCHIVE_NOT_ACTIVE,
                archiveId=archive_id,
            )

        changes = TrashChanges()
        close_list = self._prepare_closings(projection, closings, item_map, changes)
        self._prepare_openings(projection, placements, openings, changes)

        if close_list:
            await close_versions(
                self.ctx, Relation.TRASHED, close_list, Code.RESTORE_CONFLICT
            )
        if changes.created_list:
            await self.repo.create(changes.created_list)

        # Publish membership to the in-memory projection only after both writes.
        for row in changes.resolved_list:
            projection.archive_map[row["archiveId"]].trash_item_id = None
        for row in changes.created_list:
            projection.archive_map[row["archiveId"]].trash_item_id = row["trashItemId"]

        if changes.created_list or changes.resolved_list:
            projection.calculate()

        return changes

    def _prepare_closings(
        self,
        projection: Projection,
        closings: list[CloseTrashItem],
        item_map: dict[str, Row],
        changes: TrashChanges,
    ) -> list[Row]:
        close_list: list[Row] = []
        seen_set: set[str] = set()

        for closing in closings:
            item_id = closing.trash_item_id
            require(item_id not in seen_set, Code.RESTORE_CONFLICT, trashItemId=item_id)
            seen_set.add(item_id)
            require(item_id in item_map, Code.TRASH_ITEM_NOT_FOUND, trashItemId=item_id)
            item = item_map[item_id]
            archive_id = item["archiveId"]
            validate_version(item, closing.expected_version_id, Code.RESTORE_CONFLICT)

            require(
                item["trashItemId"] == item_id and archive_id in projection.scope,
                Code.RESTORE_CONFLICT,
                trashItemId=item_id,
            )
            node = projection.archive_map[archive_id]
            require(
                node.trashed
                and node.trash_item_id == item_id
                and projection.visibility_map[archive_id].count > 0,
                Code.RESTORE_CONFLICT,
                archiveId=archive_id,
            )
            close_list.append(item)
            changes.resolved_list.append(
                {
                    "trashItemId": item_id,
                    "archiveId": archive_id,
                    "deletionId": item["deletionId"],
                    "resolution": closing.resolution,
                    "resolvedAt": self.ctx.timestamp.isoformat(),
                }
            )

        return close_list

    def _prepare_openings(
        self,
        projection: Projection,
        placements: PlacementChanges,
        openings: list[OpenTrashItem],
        changes: TrashChanges,
    ) -> None:
        opening_list = list(openings)
        explicit_set = {item.archive_id for item in openings}
        require(len(explicit_set) == len(openings), Code.TRASH_ITEM_ALREADY_EXISTS)

        for archive_id, deletion_id in sorted(placements.deletion_map.items()):
            require(
                archive_id in projection.scope,
                Code.INVALID_TRASH_SCOPE,
                archiveId=archive_id,
            )
            if (
                archive_id not in explicit_set
                and projection.visibility_map[archive_id].count == 0
            ):
                opening_list.append(OpenTrashItem(archive_id, deletion_id))

        seen_set: set[str] = set()
        for item in opening_list:
            archive_id = item.archive_id
            require(
                placements.deletion_map.get(archive_id) == item.deletion_id,
                Code.INVALID_TRASH_SCOPE,
                archiveId=archive_id,
            )
            node = projection.archive_map[archive_id]
            require(
                projection.visibility_map[archive_id].count == 0 and not node.trashed,
                Code.INVALID_TRASH_SCOPE,
                archiveId=archive_id,
            )
            require(
                node.trash_item_id is None and item.trash_item_id not in seen_set,
                Code.TRASH_ITEM_ALREADY_EXISTS,
                archiveId=archive_id,
            )
            seen_set.add(item.trash_item_id)
            changes.created_list.append(
                {
                    "trashItemId": item.trash_item_id,
                    "deletionId": item.deletion_id,
                    "archiveId": archive_id,
                    "versionId": new_version(self.ctx)["versionId"],
                    "deletedAt": self.ctx.timestamp.isoformat(),
                }
            )
