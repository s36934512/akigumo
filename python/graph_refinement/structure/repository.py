from collections import defaultdict
from dataclasses import dataclass, field
from typing import LiteralString

from ..core.context import GraphContext, Row, check_id
from ..core.errors import Code, require
from ..relationship import validate_version
from .model import ROOT, ArchiveParent, Placement


@dataclass(slots=True)
class Archive:
    archive_id: str
    container: bool
    trashed: bool
    count: int
    root: bool = False
    parent_set: set[str] = field(default_factory=set)
    trash_item_id: str | None = None


async def read_archives(
    ctx: GraphContext,
    id_set: set[str] | None,
) -> dict[str, Archive]:
    """Read current incoming placements and trash membership."""
    if id_set is not None and not id_set:
        return {}

    source: LiteralString = (
        """
        MATCH (a:Archive)
        """
        if id_set is None
        else """
        UNWIND $ids AS id
        MATCH (a:Archive {id: id})
        """
    )

    row_list = await ctx.read(
        source
        + """
        OPTIONAL MATCH (p)-[r:CONTAINS]->(a)
        WHERE r.validToRevision IS NULL

        WITH a, collect(
            CASE
                WHEN r IS NULL THEN null

                WHEN p:Root AND p.singletonKey = 'ROOT'
                    THEN 'ROOT'

                WHEN p:Archive
                    AND NOT p:FileContainer
                    AND NOT p:TrashRoot
                    AND p.id IS NOT NULL
                    THEN p.id

                ELSE 'INVALID'
            END
        ) AS parents

        OPTIONAL MATCH (t:TrashRoot {singletonKey: 'TRASH'})
            -[d:TRASHED]->(a)
        WHERE d.validToRevision IS NULL

        RETURN
            a.id AS id,
            a:FileContainer AS container,
            a:Trashed AS trashed,
            a.activeParentCount AS activeCount,
            parents,
            count(d) AS itemCount,
            collect(d.trashItemId) AS items
        """,
        ids=sorted(id_set or ()),
    )

    archive_map: dict[str, Archive] = {}

    for row in row_list:
        archive_id = check_id(row["id"])
        parent_list = row["parents"]
        parent_set = set(parent_list)
        item_list = row["items"]

        require(
            archive_id not in archive_map,
            archiveId=archive_id,
        )

        require(
            "INVALID" not in parent_set and len(parent_set) == len(parent_list),
            archiveId=archive_id,
        )

        require(
            row["itemCount"] == len(item_list) and len(item_list) <= 1,
            Code.INVALID_TRASH_SCOPE,
            archiveId=archive_id,
        )

        archive_map[archive_id] = Archive(
            archive_id=archive_id,
            container=row["container"],
            trashed=row["trashed"],
            count=row["activeCount"],
            root="ROOT" in parent_set,
            parent_set=parent_set - {"ROOT"},
            trash_item_id=item_list[0] if item_list else None,
        )

    return archive_map


async def read_ancestors(
    ctx: GraphContext,
    id_set: set[str],
) -> dict[str, Archive]:
    """Read the requested archives and their complete ancestor closure."""
    archive_map: dict[str, Archive] = {}
    frontier = set(id_set)

    while frontier:
        batch = await read_archives(ctx, frontier)

        missing_set = frontier - batch.keys()

        require(
            not missing_set,
            Code.ARCHIVE_NOT_FOUND,
            archiveId=min(missing_set, default=None),
        )

        archive_map.update(batch)

        frontier = {
            parent_id
            for node in batch.values()
            for parent_id in node.parent_set
            if parent_id not in archive_map
        }

    return archive_map


async def read_descendants(
    ctx: GraphContext,
    seed_set: set[str],
) -> dict[str, list[str]]:
    """Expand each archive once and include seed and leaf nodes."""
    child_map: dict[str, list[str]] = {}
    frontier = set(seed_set)

    while frontier:
        id_list = sorted(frontier)

        for archive_id in id_list:
            child_map[archive_id] = []

        row_list = await ctx.read(
            """
            UNWIND $ids AS id

            MATCH (p:Archive {id: id})-[r:CONTAINS]->(a:Archive)
            WHERE r.validToRevision IS NULL

            RETURN
                id,
                a.id AS child

            ORDER BY
                id,
                r.position,
                r.placementId
            """,
            ids=id_list,
        )

        next_frontier: set[str] = set()

        for row in row_list:
            parent_id = row["id"]
            child_id = row["child"]

            child_map[parent_id].append(child_id)

            if child_id not in child_map:
                next_frontier.add(child_id)

        frontier = next_frontier

    return child_map


class PlacementRepository:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx

    async def _read(
        self,
        source: LiteralString,
        id_set: set[str] | None = None,
    ) -> list[Placement]:
        if id_set is not None and not id_set:
            return []

        row_list = await self.ctx.read(
            source
            + """
            WHERE r.validToRevision IS NULL

            RETURN
                p:Root AND p.singletonKey = 'ROOT' AS root,
                p:Archive
                    AND NOT p:FileContainer
                    AND NOT p:TrashRoot AS validParent,
                p.id AS parent,
                a.id AS child,
                properties(r) AS rel

            ORDER BY
                r.position,
                r.placementId
            """,
            ids=sorted(id_set or ()),
        )

        placement_list: list[Placement] = []
        seen_set: set[str] = set()

        for row in row_list:
            rel = row["rel"]

            validate_version(rel)

            placement_id = check_id(rel["placementId"])
            archive_id = check_id(row["child"])

            require(
                placement_id not in seen_set,
                placementId=placement_id,
            )

            seen_set.add(placement_id)

            require(
                row["root"] or row["validParent"],
                Code.PARENT_NOT_FOUND,
                placementId=placement_id,
            )

            parent = ROOT if row["root"] else ArchiveParent(check_id(row["parent"]))

            placement_list.append(
                Placement(
                    placement_id,
                    parent,
                    archive_id,
                    rel["position"],
                    rel["versionId"],
                    rel["validFromRevision"],
                )
            )

        return placement_list

    async def by_id(
        self,
        id_set: set[str],
    ) -> list[Placement]:
        return await self._read(
            """
            UNWIND $ids AS id

            MATCH (p)-[r:CONTAINS {placementId: id}]->(a:Archive)
            """,
            id_set,
        )

    async def parents(
        self,
        id_set: set[str],
    ) -> list[Placement]:
        return await self._read(
            """
            UNWIND $ids AS id

            MATCH (p)-[r:CONTAINS]->(a:Archive {id: id})
            """,
            id_set,
        )

    async def children(
        self,
        parent_set: set[ArchiveParent],
    ) -> list[Placement]:
        archive_id_set = {
            parent.archive_id for parent in parent_set if parent.archive_id is not None
        }

        placement_list = await self._read(
            """
            UNWIND $ids AS id

            MATCH (p:Archive {id: id})-[r:CONTAINS]->(a:Archive)
            """,
            archive_id_set,
        )

        if ROOT in parent_set:
            root_list = await self._read(
                """
                MATCH (p:Root {singletonKey: 'ROOT'})
                    -[r:CONTAINS]->(a:Archive)
                """
            )

            placement_list.extend(root_list)

        return placement_list

    async def history(
        self,
        id_set: set[str],
    ) -> dict[str, list[Row]]:
        history_map: dict[str, list[Row]] = defaultdict(list)

        if not id_set:
            return history_map

        row_list = await self.ctx.read(
            """
            UNWIND $ids AS id

            MATCH (p)-[r:CONTAINS {placementId: id}]->(a:Archive)

            RETURN
                id,
                a.id AS child,
                p.id AS parent,
                properties(r) AS rel

            ORDER BY
                id,
                r.validFromRevision DESC
            """,
            ids=sorted(id_set),
        )

        for row in row_list:
            history_map[row["id"]].append(row)

        return history_map

    async def open(
        self,
        placement_list: list[Placement],
    ) -> None:
        root_batch: list[Row] = []
        archive_batch: list[Row] = []

        for placement in placement_list:
            item = {
                "parent": placement.parent.archive_id,
                "child": placement.archive_id,
                "rel": {
                    **placement.version,
                    "placementId": placement.placement_id,
                    "position": placement.position,
                },
            }

            if placement.parent == ROOT:
                root_batch.append(item)
            else:
                archive_batch.append(item)

        if root_batch:
            await self._open(
                """
                MATCH (p:Root {singletonKey: 'ROOT'})
                """,
                root_batch,
            )

        if archive_batch:
            await self._open(
                """
                MATCH (p:Archive {id: item.parent})
                WHERE NOT p:FileContainer
                    AND NOT p:TrashRoot
                """,
                archive_batch,
            )

    async def _open(
        self,
        source: LiteralString,
        batch: list[Row],
    ) -> None:
        await self.ctx.write(
            """
            UNWIND $batch AS item
            """
            + source
            + """
            MATCH (a:Archive {id: item.child})

            CREATE (p)-[r:CONTAINS]->(a)
            SET r = item.rel

            RETURN count(r)
            """,
            batch,
        )


async def create_archives(
    ctx: GraphContext,
    batch: list[Row],
) -> None:
    if not batch:
        return

    await ctx.write(
        """
        UNWIND $batch AS item

        CREATE (a:Archive {
            id: item.id,
            activeParentCount: 0
        })

        SET a.createdAt = CASE
            WHEN item.createdAt IS NULL THEN $timestamp
            ELSE datetime(item.createdAt)
        END

        FOREACH (
            _ IN CASE WHEN item.container THEN [1] ELSE [] END |
            SET a:FileContainer
        )

        RETURN count(a)
        """,
        batch,
    )


async def validate_archives(
    ctx: GraphContext,
    id_set: set[str],
) -> None:
    if not id_set:
        return

    row_list = await ctx.read(
        """
        UNWIND $ids AS id

        MATCH (a:Archive {id: id})

        RETURN
            id,

            COUNT {
                MATCH (a)-[r:HAS_STATE]->(:EntityState)
                WHERE r.validToRevision IS NULL
            } AS states,

            COUNT {
                MATCH (a)-[r:DISPLAY_AS]->(:File)
                WHERE r.validToRevision IS NULL
            } AS files,

            a:FileContainer AS container,
            a:Trashed AS trashed,
            a.activeParentCount AS activeCount
        """,
        ids=sorted(id_set),
    )

    found_set = {row["id"] for row in row_list}
    missing_set = id_set - found_set

    require(
        not missing_set,
        Code.ARCHIVE_NOT_FOUND,
        archiveId=min(missing_set, default=None),
    )

    require(
        len(row_list) == len(id_set),
        Code.ARCHIVE_NOT_FOUND,
    )

    for row in row_list:
        archive_id = row["id"]
        state_count = row["states"]
        file_count = row["files"]
        active_count = row["activeCount"]
        container = row["container"]
        trashed = row["trashed"]

        require(
            state_count > 0,
            Code.CURRENT_STATE_NOT_FOUND,
            archiveId=archive_id,
        )

        require(
            state_count == 1,
            Code.MULTIPLE_CURRENT_STATES,
            archiveId=archive_id,
        )

        require(
            file_count <= int(container),
            Code.INVALID_CONTENT_TARGET,
            archiveId=archive_id,
        )

        require(
            type(active_count) is int and active_count >= 0,
            archiveId=archive_id,
        )

        require(
            trashed == (active_count == 0),
            archiveId=archive_id,
        )
