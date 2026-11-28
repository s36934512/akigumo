from typing import Any, ClassVar

from fractional_indexing import generate_key_between
from neo4j import AsyncManagedTransaction

from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.services.contains_position import append_contains


class ContainsPositionOperation(BaseOperation):
    operation: ClassVar[str] = "CONTAINS_POSITION"

    ACTIONS: ClassVar[tuple[str, ...]] = (
        "APPEND",
        "REMOVE",
        "REORDER",
    )

    PARENT_TYPES: ClassVar[tuple[str, ...]] = (
        "ROOT",
        "ARCHIVE",
    )

    def validate(self, payload: dict[str, Any]) -> None:
        super().validate(payload)

        action = payload.get("action")
        if action not in self.ACTIONS:
            raise ValueError(f"Unsupported action: {action}")

        parent_type = payload.get("parentType")
        if parent_type not in self.PARENT_TYPES:
            raise ValueError(f"Unsupported parentType: {parent_type}")

        if parent_type == "ARCHIVE" and not payload.get("parentId"):
            raise ValueError("parentId is required when parentType is ARCHIVE")

        if not payload.get("childId"):
            raise ValueError("childId is required")

        if action == "REORDER":
            self._validate_reorder(payload)

    @staticmethod
    def _validate_reorder(payload: dict[str, Any]) -> None:
        lower_id = payload.get("lowerId")
        upper_id = payload.get("upperId")

        if lower_id is not None and lower_id == payload["childId"]:
            raise ValueError("lowerId cannot be the same as childId")

        if upper_id is not None and upper_id == payload["childId"]:
            raise ValueError("upperId cannot be the same as childId")

        if lower_id is not None and lower_id == upper_id:
            raise ValueError("lowerId and upperId cannot be the same")

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        action = context.request.payload["action"]

        if action == "APPEND":
            return await self._append(tx, context.request.payload)

        if action == "REMOVE":
            return await self._remove(tx, context.request.payload)

        if action == "REORDER":
            return await self._reorder(tx, context.request.payload)

        raise NotImplementedError(f"Action is not implemented: {action}")

    async def _lock_parent(
        self,
        tx: AsyncManagedTransaction,
        payload: dict[str, Any],
    ) -> dict[str, Any]:
        parent_type = payload["parentType"]

        if parent_type == "ROOT":
            query = """
            MATCH (parent:Root {singletonKey: $singletonKey})
            SET parent._positionLock =
                coalesce(parent._positionLock, 0) + 1
            RETURN parent
            """
            parameters = {"singletonKey": "ROOT"}

        else:
            query = """
            MATCH (parent:Archive {id: $parentId})
            SET parent._positionLock =
                coalesce(parent._positionLock, 0) + 1
            RETURN parent
            """
            parameters = {"parentId": payload["parentId"]}

        result = await tx.run(query, parameters)
        record = await result.single()

        if record is None:
            raise ValueError(f"Parent not found: {parent_type}")

        return record["parent"]

    async def _get_children(
        self,
        tx: AsyncManagedTransaction,
        payload: dict[str, Any],
    ) -> list[dict[str, Any]]:
        if payload["parentType"] == "ROOT":
            query = """
            MATCH (parent:Root {singletonKey: $singletonKey})
                  -[relationship:CONTAINS]->(child:Archive)
            RETURN
                child.id AS childId,
                relationship.position AS position
            ORDER BY relationship.position
            """
            parameters = {"singletonKey": "ROOT"}

        else:
            query = """
            MATCH (parent:Archive {id: $parentId})
                  -[relationship:CONTAINS]->(child:Archive)
            RETURN
                child.id AS childId,
                relationship.position AS position
            ORDER BY relationship.position
            """
            parameters = {"parentId": payload["parentId"]}

        result = await tx.run(query, parameters)

        return [
            {
                "childId": record["childId"],
                "position": record["position"],
            }
            async for record in result
        ]

    async def _append(
        self,
        tx: AsyncManagedTransaction,
        payload: dict[str, Any],
    ) -> OperationResult:
        result = await append_contains(
            tx=tx,
            parent_type=payload["parentType"],
            parent_id=payload.get("parentId"),
            child_id=payload["childId"],
        )

        return OperationResult(
            records=[
                {
                    "childId": result["childId"],
                    "position": result["position"],
                }
            ],
            metadata={"created": result["created"]},
        )

    async def _remove(
        self,
        tx: AsyncManagedTransaction,
        payload: dict[str, Any],
    ) -> OperationResult:
        await self._lock_parent(tx, payload)

        if payload["parentType"] == "ROOT":
            query = """
            MATCH (parent:Root {singletonKey: $singletonKey})
                  -[relationship:CONTAINS]->
                  (child:Archive {id: $childId})
            DELETE relationship
            RETURN child.id AS childId
            """
            parameters = {
                "singletonKey": "ROOT",
                "childId": payload["childId"],
            }

        else:
            query = """
            MATCH (parent:Archive {id: $parentId})
                  -[relationship:CONTAINS]->
                  (child:Archive {id: $childId})
            DELETE relationship
            RETURN child.id AS childId
            """
            parameters = {
                "parentId": payload["parentId"],
                "childId": payload["childId"],
            }

        result = await tx.run(query, parameters)
        record = await result.single()

        if record is None:
            return OperationResult(
                metadata={"removed": False},
            )

        return OperationResult(
            records=[{"childId": record["childId"]}],
            metadata={"removed": True},
        )

    async def _reorder(
        self,
        tx: AsyncManagedTransaction,
        payload: dict[str, Any],
    ) -> OperationResult:
        await self._lock_parent(tx, payload)

        children = await self._get_children(tx, payload)

        child_id = payload["childId"]
        lower_id = payload.get("lowerId")
        upper_id = payload.get("upperId")

        child = next(
            (item for item in children if item["childId"] == child_id),
            None,
        )

        if child is None:
            raise ValueError(
                f"Child is not contained by the specified parent: {child_id}"
            )

        remaining = [item for item in children if item["childId"] != child_id]

        lower = (
            next(
                (item for item in remaining if item["childId"] == lower_id),
                None,
            )
            if lower_id is not None
            else None
        )

        upper = (
            next(
                (item for item in remaining if item["childId"] == upper_id),
                None,
            )
            if upper_id is not None
            else None
        )

        if lower_id is not None and lower is None:
            raise ValueError(f"Lower neighbor not found: {lower_id}")

        if upper_id is not None and upper is None:
            raise ValueError(f"Upper neighbor not found: {upper_id}")

        if lower is not None and upper is None:
            lower_index = remaining.index(lower)
            upper = (
                remaining[lower_index + 1] if lower_index + 1 < len(remaining) else None
            )

        elif upper is not None and lower is None:
            upper_index = remaining.index(upper)
            lower = remaining[upper_index - 1] if upper_index > 0 else None

        elif lower is not None and upper is not None:
            lower_index = remaining.index(lower)
            upper_index = remaining.index(upper)

            if upper_index != lower_index + 1:
                raise ValueError("Lower and upper neighbors are not adjacent")

        position = generate_key_between(
            lower["position"] if lower else None,
            upper["position"] if upper else None,
        )

        if position == child["position"]:
            return OperationResult(
                records=[child],
                metadata={"reordered": False, "unchanged": True},
            )

        if payload["parentType"] == "ROOT":
            query = """
            MATCH (parent:Root {singletonKey: $singletonKey})
                  -[relationship:CONTAINS]->
                  (child:Archive {id: $childId})
            SET relationship.position = $position
            RETURN
                child.id AS childId,
                relationship.position AS position
            """
            parameters = {
                "singletonKey": "ROOT",
                "childId": child_id,
                "position": position,
            }

        else:
            query = """
            MATCH (parent:Archive {id: $parentId})
                  -[relationship:CONTAINS]->
                  (child:Archive {id: $childId})
            SET relationship.position = $position
            RETURN
                child.id AS childId,
                relationship.position AS position
            """
            parameters = {
                "parentId": payload["parentId"],
                "childId": child_id,
                "position": position,
            }

        result = await tx.run(query, parameters)
        record = await result.single()

        if record is None:
            raise ValueError(f"CONTAINS relationship not found for child: {child_id}")

        return OperationResult(
            records=[
                {
                    "childId": record["childId"],
                    "position": record["position"],
                }
            ],
            metadata={"reordered": True},
        )
