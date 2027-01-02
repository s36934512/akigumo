from collections import defaultdict

from ..algorithms.longest_increasing_subsequence import (
    longest_increasing_subsequence_indices,
)
from ..core.context import GraphContext, check_id
from ..core.errors import Code, require
from ..relationship import (
    Relation,
    close_versions,
    is_current,
    new_version,
    validate_version,
)
from .model import (
    ArchiveParent,
    ClosePlacement,
    OpenPlacement,
    Placement,
    PlacementChanges,
    PlacementPlan,
    Position,
)
from .position import allocate_positions
from .repository import Archive, PlacementRepository, read_ancestors, read_archives
from .visibility import Projection

_LAST_POSITION = Position("LAST")


class PlacementManager:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx
        self.repo = PlacementRepository(ctx)

    async def get_placements(self, id_set: set[str]) -> dict[str, Placement]:
        result = {p.placement_id: p for p in await self.repo.by_id(id_set)}
        missing = id_set - result.keys()
        require(
            not missing,
            Code.PLACEMENT_NOT_FOUND,
            placementId=min(missing, default=None),
        )
        return result

    async def get_placement(self, placement_id: str) -> Placement:
        return (await self.get_placements({placement_id}))[placement_id]

    async def get_children(self, parent: ArchiveParent) -> list[Placement]:
        return await self.repo.children({parent})

    async def get_parents(self, archive_id: str) -> list[Placement]:
        return await self.repo.parents({archive_id})

    @staticmethod
    def create(
        plan: PlacementPlan,
        parent: ArchiveParent,
        archive_id: str,
        position: str | Position = _LAST_POSITION,
    ) -> OpenPlacement:
        item = OpenPlacement(parent, archive_id, position)
        plan.openings.append(item)
        return item

    @staticmethod
    def close(
        plan: PlacementPlan,
        old: Placement,
        *,
        deletion_id: str | None = None,
        extract: bool = False,
    ) -> None:
        plan.closings.append(
            ClosePlacement(old.placement_id, old.version_id, deletion_id, extract)
        )

    def move(
        self,
        plan: PlacementPlan,
        old: Placement,
        parent: ArchiveParent,
        position: str | Position = _LAST_POSITION,
    ) -> None:
        self.close(plan, old)
        plan.openings.append(
            OpenPlacement(parent, old.archive_id, position, old.placement_id)
        )

    def reorder(
        self, plan: PlacementPlan, old: Placement, position: str | Position
    ) -> None:
        self.move(plan, old, old.parent, position)

    async def reorder_batch(
        self, parent: ArchiveParent, placement_id_list: list[str]
    ) -> PlacementPlan:
        """Compile a complete sibling permutation, retaining a longest ordered subsequence."""
        sibling_list = await self.get_children(parent)
        index_map = {p.placement_id: i for i, p in enumerate(sibling_list)}
        require(
            set(placement_id_list) == index_map.keys()
            and len(placement_id_list) == len(sibling_list),
            Code.PLACEMENT_VERSION_CONFLICT,
            parent=parent.as_dict(),
        )

        order = [index_map[placement_id] for placement_id in placement_id_list]
        keep_set = set(longest_increasing_subsequence_indices(order))
        plan = PlacementPlan()
        anchor = Position("FIRST")

        for i, index in enumerate(order):
            old = sibling_list[index]
            if i in keep_set:
                anchor = Position("AFTER", old.placement_id)
            else:
                self.reorder(plan, old, anchor)
        return plan

    def replace(
        self,
        plan: PlacementPlan,
        old: Placement,
        archive_id: str,
        *,
        deletion_id: str | None,
    ) -> OpenPlacement:
        self.close(plan, old, deletion_id=deletion_id)
        return self.create(plan, old.parent, archive_id, old.position)

    async def compile(self, plan: PlacementPlan) -> PlacementChanges:
        if not plan.openings and not plan.closings:
            return PlacementChanges()

        open_map = {check_id(p.placement_id): p for p in plan.openings}
        close_map = {check_id(p.placement_id): p for p in plan.closings}
        require(len(open_map) == len(plan.openings), Code.PLACEMENT_ALREADY_EXISTS)
        require(len(close_map) == len(plan.closings), Code.PLACEMENT_VERSION_CONFLICT)

        old_map = await self.get_placements(set(close_map))
        archive_map = await self._read_endpoints([*old_map.values(), *plan.openings])
        changes = PlacementChanges()

        self._validate_closings(old_map, close_map, open_map, archive_map, changes)
        if not open_map:
            changes.closed = list(old_map.values())
            return changes

        group_map = await self._group_openings(open_map, close_map, changes)
        await self._allocate_siblings(group_map, old_map, changes)
        return changes

    async def _read_endpoints(
        self, edge_list: list[Placement | OpenPlacement]
    ) -> dict[str, Archive]:
        parent_id_set = {
            p.parent.archive_id for p in edge_list if p.parent.archive_id is not None
        }
        child_set = {check_id(p.archive_id) for p in edge_list}
        archive_map = await read_archives(self.ctx, parent_id_set | child_set)

        for item in edge_list:
            archive_id, parent_id = item.archive_id, item.parent.archive_id
            restoring = (
                isinstance(item, OpenPlacement) and item.restore_version_id is not None
            )
            require(
                archive_id in archive_map, Code.ARCHIVE_NOT_FOUND, archiveId=archive_id
            )
            require(
                archive_id != parent_id, Code.SELF_CONTAINMENT, archiveId=archive_id
            )
            if parent_id is not None:
                require(
                    parent_id in archive_map,
                    Code.RESTORE_PARENT_NOT_FOUND
                    if restoring
                    else Code.PARENT_NOT_FOUND,
                    parentId=parent_id,
                )
                require(
                    not archive_map[parent_id].container,
                    Code.FILE_CONTAINER_CANNOT_CONTAIN,
                    parentId=parent_id,
                )

        return archive_map

    @staticmethod
    def _validate_closings(
        old_map: dict[str, Placement],
        close_map: dict[str, ClosePlacement],
        open_map: dict[str, OpenPlacement],
        archive_map: dict[str, Archive],
        changes: PlacementChanges,
    ) -> None:
        for placement_id, old in old_map.items():
            close = close_map[placement_id]
            archive_id = old.archive_id
            validate_version(
                old.version,
                check_id(close.expected_version_id, Code.PLACEMENT_VERSION_CONFLICT),
                Code.PLACEMENT_VERSION_CONFLICT,
            )
            parent_id = old.parent.archive_id

            if close.extract:
                require(
                    parent_id is not None
                    and archive_map[parent_id].trashed
                    and archive_map[archive_id].trashed
                    and placement_id not in open_map
                    and close.deletion_id is None,
                    Code.INVALID_TRASH_SCOPE,
                    placementId=placement_id,
                )
            else:
                require(
                    parent_id is None or not archive_map[parent_id].trashed,
                    Code.PARENT_NOT_ACTIVE,
                    parentId=parent_id,
                )
                require(
                    not archive_map[archive_id].trashed,
                    Code.ARCHIVE_NOT_ACTIVE,
                    archiveId=archive_id,
                )

            if close.deletion_id is not None:
                deletion_id = check_id(close.deletion_id)
                require(
                    placement_id not in open_map
                    and changes.deletion_map.get(archive_id, deletion_id)
                    == deletion_id,
                    Code.INVALID_TRASH_SCOPE,
                    archiveId=archive_id,
                )
                changes.deletion_map[archive_id] = deletion_id
                changes.deleted_placement_map[placement_id] = deletion_id
            elif placement_id not in open_map:
                changes.strict_set.add(archive_id)

    async def _group_openings(
        self,
        open_map: dict[str, OpenPlacement],
        close_map: dict[str, ClosePlacement],
        changes: PlacementChanges,
    ) -> dict[ArchiveParent, list[OpenPlacement]]:
        history_map = await self.repo.history(set(open_map))
        group_map: dict[ArchiveParent, list[OpenPlacement]] = defaultdict(list)
        for placement_id, opening in open_map.items():
            history = history_map.get(placement_id, [])
            require(
                all(row["child"] == opening.archive_id for row in history),
                Code.PLACEMENT_VERSION_CONFLICT,
                placementId=placement_id,
            )
            active_count = sum(is_current(row["rel"]) for row in history)
            require(
                active_count == int(placement_id in close_map),
                Code.PLACEMENT_ALREADY_EXISTS,
                placementId=placement_id,
            )

            if opening.restore_version_id is not None:
                require(
                    placement_id not in close_map and bool(history),
                    Code.RESTORE_CONFLICT,
                    placementId=placement_id,
                )
                last = history[0]
                validate_version(
                    last["rel"],
                    opening.restore_version_id,
                    Code.RESTORE_CONFLICT,
                    historical=True,
                )
                require(
                    last["parent"] == opening.parent.archive_id
                    and last["rel"]["position"] == opening.position,
                    Code.RESTORE_CONFLICT,
                    placementId=placement_id,
                )
                changes.restored_list.append(
                    {
                        "placementId": placement_id,
                        "versionId": opening.restore_version_id,
                        "archiveId": opening.archive_id,
                        "restoredAt": self.ctx.timestamp.isoformat(),
                    }
                )
            elif placement_id not in close_map:
                require(
                    not history, Code.PLACEMENT_ALREADY_EXISTS, placementId=placement_id
                )
            group_map[opening.parent].append(opening)

        return group_map

    async def _allocate_siblings(
        self,
        group_map: dict[ArchiveParent, list[OpenPlacement]],
        old_map: dict[str, Placement],
        changes: PlacementChanges,
    ) -> None:
        parent_set = set(group_map)
        retained_map: dict[ArchiveParent, list[Placement]] = defaultdict(list)
        for old in await self.repo.children(parent_set):
            if old.placement_id not in old_map:
                retained_map[old.parent].append(old)

        closing_map = old_map.copy()
        for parent, opening_list in group_map.items():
            retained = retained_map[parent]
            sibling_list: list[Placement | OpenPlacement] = [*retained, *opening_list]
            seen_set: set[str] = set()
            for sibling in sibling_list:
                require(
                    sibling.archive_id not in seen_set,
                    Code.PLACEMENT_ALREADY_EXISTS,
                    parent=parent.as_dict(),
                    archiveId=sibling.archive_id,
                )
                seen_set.add(sibling.archive_id)

            position_map = allocate_positions(retained, opening_list)
            for sibling in sibling_list:
                placement_id = sibling.placement_id
                position = position_map[placement_id]
                previous = (
                    sibling
                    if isinstance(sibling, Placement)
                    else old_map.get(placement_id)
                )
                if (
                    previous
                    and previous.parent == parent
                    and previous.position == position
                ):
                    closing_map.pop(placement_id, None)
                    continue
                if previous:
                    closing_map[placement_id] = previous
                version = new_version(self.ctx)
                changes.opened.append(
                    Placement(
                        placement_id,
                        parent,
                        sibling.archive_id,
                        position,
                        version["versionId"],
                        self.ctx.revision,
                    )
                )

        changes.closed = list(closing_map.values())

    async def execute(self, plan: PlacementPlan) -> PlacementChanges:
        changes = await self.compile(plan)
        if not changes.closed and not changes.opened:
            return changes

        await close_versions(
            self.ctx,
            Relation.CONTAINS,
            [p.version for p in changes.closed],
            Code.PLACEMENT_VERSION_CONFLICT,
        )
        await self.repo.open(changes.opened)

        # Every new cycle includes a new edge. Inspect its final ancestor closure.
        affected = changes.topology_set
        if changes.opened and affected:
            final = Projection(await read_ancestors(self.ctx, affected), affected)
            final.calculate()
            for item in plan.openings:
                parent_id = item.parent.archive_id
                if parent_id is not None and item.archive_id in affected:
                    require(
                        final.visibility_map[parent_id].count > 0,
                        Code.RESTORE_PARENT_NOT_ACTIVE
                        if item.restore_version_id is not None
                        else Code.PARENT_NOT_ACTIVE,
                        parentId=parent_id,
                    )
        return changes
