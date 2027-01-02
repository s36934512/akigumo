from collections import defaultdict, deque
from dataclasses import dataclass, field

from ..core.context import GraphContext, Row
from ..core.errors import Code, require
from .repository import Archive, read_ancestors, read_archives, read_descendants


def topological_order(archive_map: dict[str, Archive]) -> list[str]:
    remaining_map: dict[str, int] = {}
    child_map: dict[str, list[str]] = defaultdict(list)

    for archive_id, node in archive_map.items():
        remaining_map[archive_id] = len(node.parent_set)

        for parent_id in node.parent_set:
            require(
                parent_id in archive_map,
                Code.PARENT_NOT_FOUND,
                parentId=parent_id,
            )
            child_map[parent_id].append(archive_id)

    queue = deque(
        sorted(archive_id for archive_id, count in remaining_map.items() if count == 0)
    )
    order: list[str] = []

    while queue:
        archive_id = queue.popleft()
        order.append(archive_id)

        for child_id in child_map.get(archive_id, ()):
            remaining_map[child_id] -= 1

            if remaining_map[child_id] == 0:
                queue.append(child_id)

    if len(order) != len(archive_map):
        require(
            False,
            Code.CYCLE_DETECTED,
            archiveId=min(
                archive_id for archive_id, count in remaining_map.items() if count > 0
            ),
        )

    return order


@dataclass(frozen=True, slots=True)
class Visibility:
    count: int
    trash_reachable: bool

    @property
    def active(self) -> bool:
        return self.count > 0

    @property
    def orphan(self) -> bool:
        return not self.active and not self.trash_reachable


@dataclass(slots=True)
class Projection:
    archive_map: dict[str, Archive]
    scope: set[str]
    visibility_map: dict[str, Visibility] = field(default_factory=dict)

    def calculate(
        self,
        excluded_item_set: frozenset[str] = frozenset(),
    ) -> None:
        visibility_map: dict[str, Visibility] = {}

        for archive_id in topological_order(self.archive_map):
            node = self.archive_map[archive_id]

            count = int(node.root)
            trash_reachable = (
                node.trash_item_id is not None
                and node.trash_item_id not in excluded_item_set
            )

            for parent_id in node.parent_set:
                parent = visibility_map[parent_id]

                count += int(parent.active)
                trash_reachable |= parent.trash_reachable

            visibility_map[archive_id] = Visibility(
                count=count,
                trash_reachable=trash_reachable,
            )

        self.visibility_map = visibility_map

    def inconsistent_ids(self) -> list[str]:
        mismatch_list: list[str] = []

        for archive_id in sorted(self.scope):
            node = self.archive_map[archive_id]
            final = self.visibility_map[archive_id]

            if (
                final.orphan
                or (final.active and node.trash_item_id is not None)
                or node.count != final.count
                or node.trashed != (not final.active)
            ):
                mismatch_list.append(archive_id)

        return mismatch_list


@dataclass(slots=True)
class VisibilityChanges:
    activated_set: set[str] = field(default_factory=set)
    trashed_set: set[str] = field(default_factory=set)
    updated_set: set[str] = field(default_factory=set)


class VisibilityManager:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx

    async def recalculate(
        self,
        seed_set: set[str] | None = None,
    ) -> Projection:
        if seed_set is None:
            archive_map = await read_archives(self.ctx, None)
            scope = set(archive_map)
        elif not seed_set:
            return Projection(archive_map={}, scope=set())
        else:
            child_map = await read_descendants(self.ctx, seed_set)
            scope = set(child_map)
            archive_map = await read_ancestors(self.ctx, scope)

        projection = Projection(
            archive_map=archive_map,
            scope=scope,
        )
        projection.calculate()

        return projection

    async def check_consistency(self) -> list[str]:
        projection = await self.recalculate()
        return projection.inconsistent_ids()

    async def rebuild(self) -> VisibilityChanges:
        projection = await self.recalculate()
        return await self.apply(projection)

    async def apply(self, projection: Projection) -> VisibilityChanges:
        changes = VisibilityChanges()
        batch: list[Row] = []

        for archive_id in projection.inconsistent_ids():
            node = projection.archive_map[archive_id]
            final = projection.visibility_map[archive_id]

            require(
                not final.orphan,
                Code.ORPHAN_ARCHIVE,
                archiveId=archive_id,
            )

            require(
                not (final.active and node.trash_item_id is not None),
                Code.INVALID_TRASH_SCOPE,
                archiveId=archive_id,
                trashItemId=node.trash_item_id,
            )

            if final.active and (node.trashed or node.count == 0):
                changes.activated_set.add(archive_id)
            elif not final.active and not node.trashed:
                changes.trashed_set.add(archive_id)

            changes.updated_set.add(archive_id)

            batch.append(
                {
                    "id": archive_id,
                    "count": final.count,
                }
            )

        if not batch:
            return changes

        await self.ctx.write(
            """
            UNWIND $batch AS item
            MATCH (a:Archive {id: item.id})

            SET a.activeParentCount = item.count

            FOREACH (
                _ IN CASE WHEN item.count = 0 THEN [1] ELSE [] END |
                SET a:Trashed
            )

            FOREACH (
                _ IN CASE WHEN item.count > 0 THEN [1] ELSE [] END |
                REMOVE a:Trashed
            )

            RETURN count(a)
            """,
            batch,
        )

        return changes
