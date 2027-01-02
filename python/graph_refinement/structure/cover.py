from collections import defaultdict, deque
from collections.abc import Iterator
from dataclasses import dataclass
from typing import Literal

from fractional_indexing import generate_n_keys_between

from ..core.context import GraphContext, Row, check_id
from ..core.errors import Code, GraphError, require
from ..relationship import Relation, close_versions, new_version, validate_version
from .repository import read_archives, read_descendants


@dataclass(frozen=True, slots=True)
class CoverChange:
    archive_id: str
    target_list: tuple[str, ...]
    expected_version_list: tuple[str, ...] | None = None

    def __post_init__(self) -> None:
        check_id(self.archive_id, Code.INVALID_COVER)
        require(
            len(set(self.target_list)) == len(self.target_list),
            Code.INVALID_COVER,
            archiveId=self.archive_id,
        )
        for target_id in self.target_list:
            check_id(target_id, Code.INVALID_COVER)


@dataclass(frozen=True, slots=True)
class CoverPolicy:
    # None means unknown. An empty set certifies that no inspected file qualifies.
    image_file_set: frozenset[str] | None = None
    on_invalid: Literal["REJECT", "CLOSE", "REFILL"] = "REJECT"

    def __post_init__(self) -> None:
        require(self.on_invalid in ("REJECT", "CLOSE", "REFILL"), Code.INVALID_COVER)

    def is_image(self, file_id: str) -> bool:
        image_set = self.image_file_set
        if image_set is None:
            raise GraphError(Code.COVER_ELIGIBILITY_REQUIRED, fileId=file_id)
        return file_id in image_set


class CoverRepository:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx

    async def owners(self, target_set: set[str]) -> set[str]:
        if not target_set:
            return set()

        row_list = await self.ctx.read(
            """
            UNWIND $ids AS id
            MATCH (a:Archive)-[r:COVER]->(:Archive {id: id})
            WHERE r.validToRevision IS NULL
            RETURN DISTINCT a.id AS id
            """,
            ids=sorted(target_set),
        )
        return {row["id"] for row in row_list}

    async def current(self, owner_set: set[str]) -> dict[str, list[Row]]:
        cover_map: dict[str, list[Row]] = defaultdict(list)
        if not owner_set:
            return cover_map

        row_list = await self.ctx.read(
            """
            UNWIND $ids AS id
            MATCH (:Archive {id: id})-[r:COVER]->(f:Archive)
            WHERE r.validToRevision IS NULL
            RETURN id, r {.*, target: f.id} AS cover
            ORDER BY id, r.position, f.id
            """,
            ids=sorted(owner_set),
        )
        for row in row_list:
            cover = row["cover"]
            validate_version(cover)
            cover_map[row["id"]].append(cover)

        return cover_map

    async def files(self, id_set: set[str]) -> dict[str, str]:
        if not id_set:
            return {}

        row_list = await self.ctx.read(
            """
            UNWIND $ids AS id
            MATCH (:Archive:FileContainer {id: id})-[r:DISPLAY_AS]->(f:File)
            WHERE r.validToRevision IS NULL
            RETURN id, f.id AS fileId
            """,
            ids=sorted(id_set),
        )
        file_map = {row["id"]: row["fileId"] for row in row_list}
        require(len(file_map) == len(row_list), Code.CONTENT_VERSION_CONFLICT)
        return file_map

    async def publish(self, batch: list[Row]) -> None:
        if not batch:
            return

        await self.ctx.write(
            """
            UNWIND $batch AS item
            MATCH (a:Archive {id: item.owner}),
                  (f:Archive:FileContainer {id: item.target})
            WHERE NOT a:FileContainer
            CREATE (a)-[r:COVER]->(f)
            SET r = item.version
            SET r.position = item.position
            RETURN count(r)
            """,
            batch,
            Code.INVALID_COVER,
        )


def ordered_descendants(child_map: dict[str, list[str]], owner: str) -> Iterator[str]:
    """Visit each descendant once in breadth-first placement order."""
    seen_set = {owner}
    queue = deque([owner])
    while queue:
        parent_id = queue.popleft()
        for child_id in child_map[parent_id]:
            if child_id in seen_set:
                continue
            seen_set.add(child_id)
            queue.append(child_id)
            yield child_id


def _explicit_positions(
    change: CoverChange,
    current_map: dict[str, Row],
    descendant_set: set[str],
    file_map: dict[str, str],
    policy: CoverPolicy,
) -> dict[str, str]:
    if change.expected_version_list is not None:
        require(
            tuple(row["versionId"] for row in current_map.values())
            == change.expected_version_list,
            Code.COVER_IN_USE,
            archiveId=change.archive_id,
        )

    for target_id in change.target_list:
        require(
            target_id in descendant_set
            and target_id in file_map
            and policy.is_image(file_map[target_id]),
            Code.INVALID_COVER,
            archiveId=change.archive_id,
            targetId=target_id,
        )

    if tuple(current_map) == change.target_list:
        return {target_id: row["position"] for target_id, row in current_map.items()}

    keys = generate_n_keys_between(None, None, len(change.target_list))
    return dict(zip(change.target_list, keys, strict=True))


def _maintain_positions(
    owner_id: str,
    current_map: dict[str, Row],
    descendant_list: list[str],
    file_map: dict[str, str],
    content_set: set[str],
    policy: CoverPolicy,
) -> dict[str, str]:
    descendant_set = set(descendant_list)
    position_map: dict[str, str] = {}

    for target_id, row in current_map.items():
        valid = target_id in descendant_set and target_id in file_map
        # Keep the prior qualification unless the displayed file changed.
        if valid and target_id in content_set:
            valid = policy.is_image(file_map[target_id])

        if valid:
            position_map[target_id] = row["position"]
        else:
            require(
                policy.on_invalid != "REJECT",
                Code.COVER_IN_USE,
                archiveId=owner_id,
                targetId=target_id,
            )

    if current_map and not position_map and policy.on_invalid == "REFILL":
        for target_id in descendant_list:
            if target_id in file_map and policy.is_image(file_map[target_id]):
                position_map[target_id] = "a0"
                break

    return position_map


class CoverManager:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx
        self.repo = CoverRepository(ctx)

    async def apply(
        self,
        change_list: list[CoverChange],
        policy: CoverPolicy,
        moved_scope: set[str],
        content_set: set[str],
    ) -> set[str]:
        """Reconcile explicit edits and affected covers in the current transaction."""
        change_map = {change.archive_id: change for change in change_list}
        require(len(change_map) == len(change_list), Code.INVALID_COVER)

        owner_set = await self.repo.owners(moved_scope | content_set)
        owner_set.update(change_map)
        if not owner_set:
            return set()

        archive_map = await read_archives(self.ctx, owner_set)
        cover_map = await self.repo.current(owner_set)
        child_map = await read_descendants(self.ctx, owner_set)
        file_map = await self.repo.files(set(child_map))

        batch: list[Row] = []
        close_list: list[Row] = []
        affected_set: set[str] = set()

        for owner_id in sorted(owner_set):
            require(
                owner_id in archive_map and not archive_map[owner_id].container,
                Code.INVALID_COVER,
                archiveId=owner_id,
            )
            current_list = cover_map.get(owner_id, [])
            current_map = {row["target"]: row for row in current_list}
            require(
                len(current_map) == len(current_list),
                Code.INVALID_COVER,
                archiveId=owner_id,
            )

            change = change_map.get(owner_id)
            if change is not None:
                position_map = _explicit_positions(
                    change,
                    current_map,
                    set(ordered_descendants(child_map, owner_id)),
                    file_map,
                    policy,
                )
            else:
                position_map = _maintain_positions(
                    owner_id,
                    current_map,
                    list(ordered_descendants(child_map, owner_id)),
                    file_map,
                    content_set,
                    policy,
                )

            # A changed file can affect the rendered cover without changing its edge.
            if not content_set.isdisjoint(position_map):
                affected_set.add(owner_id)

            for target_id, row in current_map.items():
                if position_map.get(target_id) != row["position"]:
                    close_list.append(row)
                    affected_set.add(owner_id)

            for target_id, position in position_map.items():
                previous = current_map.get(target_id)
                if previous is not None and previous["position"] == position:
                    continue
                batch.append(
                    {
                        "owner": owner_id,
                        "target": target_id,
                        "position": position,
                        "version": new_version(self.ctx),
                    }
                )
                affected_set.add(owner_id)

        if close_list:
            await close_versions(
                self.ctx, Relation.COVER, close_list, Code.COVER_IN_USE
            )
        if batch:
            await self.repo.publish(batch)

        return affected_set
