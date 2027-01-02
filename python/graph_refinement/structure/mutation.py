from collections.abc import Awaitable, Callable

from ..content import ContentVersionManager
from ..core.context import GraphContext, GraphOperation, Row, check_id
from ..core.errors import Code, require
from ..core.transaction import GraphTransaction
from ..entity_state import EntityStateManager
from .cover import CoverManager
from .model import PlacementChanges
from .placement import PlacementManager
from .plan import StructureMutationPlan
from .repository import create_archives, validate_archives
from .result import MutationResult
from .trash import TrashManager
from .visibility import Projection, VisibilityManager

type PlanCompiler = Callable[[GraphContext], Awaitable[StructureMutationPlan]]


class StructureMutation:
    def __init__(self, ctx: GraphContext):
        self.ctx = ctx

        self.placement = PlacementManager(ctx)
        self.visibility = VisibilityManager(ctx)
        self.trash = TrashManager(ctx)
        self.state = EntityStateManager(ctx)
        self.content = ContentVersionManager(ctx)
        self.cover = CoverManager(ctx)

    @staticmethod
    async def execute(
        transaction: GraphTransaction,
        operation: GraphOperation,
        compile_plan: PlanCompiler,
    ) -> Row:
        async def apply_attempt(ctx: GraphContext) -> Row:
            plan = await compile_plan(ctx)
            mutation = StructureMutation(ctx)

            return await mutation.apply(plan)

        return await transaction.execute(operation, apply_attempt)

    async def apply(self, plan: StructureMutationPlan) -> Row:
        """Apply a structure mutation within the current graph transaction."""
        new_archive_set = self._validate_new_archives(plan)
        closing_item_set = self._validate_trash_closings(plan)

        await create_archives(
            self.ctx,
            [
                {
                    "id": archive.archive_id,
                    "container": archive.file_container,
                    "createdAt": archive.created_at,
                }
                for archive in plan.new_archive_list
            ],
        )

        changes = await self.placement.execute(plan.placement_plan)

        item_map = await self.trash.repo.items(closing_item_set)

        require(
            closing_item_set == item_map.keys(),
            Code.RESTORE_CONFLICT,
        )

        resolved_set = {item["archiveId"] for item in item_map.values()}

        opening_set = {item.archive_id for item in plan.trash_openings}

        restore_set = plan.restore_descendant_set
        topology_set = changes.topology_set
        child_set = changes.child_set

        seed_set = (
            topology_set | new_archive_set | opening_set | resolved_set | restore_set
        )

        projection = await self.visibility.recalculate(seed_set)

        self._validate_projection(
            projection=projection,
            changes=changes,
            new_archive_set=new_archive_set,
            restore_set=restore_set,
            resolved_set=resolved_set,
            seed_set=seed_set,
        )

        trash = await self.trash.apply(
            projection,
            changes,
            plan.trash_openings,
            plan.trash_closings,
            item_map,
        )

        visibility = await self.visibility.apply(projection)

        state_list = await self.state.apply(plan.state_changes)

        removal_list = await self.content.remove_versions(
            plan.content_removals,
        )

        content_list = await self.content.apply(
            plan.content_changes,
        )

        require(
            {c.archive_id for c in plan.content_clears}.isdisjoint(
                c.archive_id for c in plan.content_changes
            ),
            Code.CONTENT_VERSION_CONFLICT,
        )
        content_list.extend(await self.content.clear_current(plan.content_clears))
        content_set = {item["archiveId"] for item in content_list}

        removal_set = {item["archiveId"] for item in removal_list}

        moved_scope = projection.scope if topology_set and changes.closed else set()

        cover_set = await self.cover.apply(
            plan.cover_changes,
            plan.cover_policy,
            moved_scope,
            content_set,
        )

        state_archive_set = {
            item["entityId"] for item in state_list if item["entityType"] == "Archive"
        }

        search_set = (
            seed_set
            | child_set
            | changes.parent_set
            | visibility.updated_set
            | cover_set
            | plan.affected_archive_ids
            | content_set
            | removal_set
            | state_archive_set
        )

        await validate_archives(self.ctx, search_set)

        return MutationResult(
            changes,
            trash,
            visibility,
            cover_set,
            search_set,
            state_list,
            content_list,
            removal_list,
        ).as_dict()

    @staticmethod
    def _validate_new_archives(
        plan: StructureMutationPlan,
    ) -> set[str]:
        archive_id_set = {
            check_id(archive.archive_id) for archive in plan.new_archive_list
        }

        require(
            len(archive_id_set) == len(plan.new_archive_list),
            Code.INVALID_OPERATION,
        )

        return archive_id_set

    @staticmethod
    def _validate_trash_closings(
        plan: StructureMutationPlan,
    ) -> set[str]:
        item_id_set = {
            check_id(closing.trash_item_id) for closing in plan.trash_closings
        }

        require(
            len(item_id_set) == len(plan.trash_closings),
            Code.RESTORE_CONFLICT,
        )

        return item_id_set

    @staticmethod
    def _validate_projection(
        *,
        projection: Projection,
        changes: PlacementChanges,
        new_archive_set: set[str],
        restore_set: set[str],
        resolved_set: set[str],
        seed_set: set[str],
    ) -> None:
        allowed_set = restore_set | resolved_set

        opened_archive_set = {placement.archive_id for placement in changes.opened}

        for archive_id in sorted(restore_set):
            node = projection.archive_map[archive_id]
            final = projection.visibility_map[archive_id]

            require(
                node.trashed and node.trash_item_id is None,
                Code.ARCHIVE_NOT_TRASHED,
                archiveId=archive_id,
            )

            require(
                archive_id in opened_archive_set and final.active,
                Code.RESTORE_CONFLICT,
                archiveId=archive_id,
            )

        for archive_id in sorted(opened_archive_set & seed_set):
            node = projection.archive_map[archive_id]

            if node.trashed:
                require(
                    archive_id in allowed_set,
                    Code.ARCHIVE_NOT_ACTIVE,
                    archiveId=archive_id,
                )

        for archive_id in sorted(new_archive_set):
            final = projection.visibility_map[archive_id]

            require(
                final.active,
                Code.ORPHAN_ARCHIVE,
                archiveId=archive_id,
            )
