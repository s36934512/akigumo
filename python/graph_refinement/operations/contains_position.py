from typing import Any, ClassVar

from fractional_indexing import generate_key_between
from neo4j import AsyncManagedTransaction

from graph_refinement.algorithms.longest_increasing_subsequence import (
    longest_increasing_subsequence_indices,
)
from graph_refinement.core.context import ExecutionContext, OperationResult
from graph_refinement.core.operation import BaseOperation
from graph_refinement.position.fractional_index import generate_positions
from graph_refinement.services.contains_position import (
    append_contains,
    append_locked_batch,
    lock_parent,
)


class ContainsPositionOperation(BaseOperation):
    operation: ClassVar[str] = "CONTAINS_POSITION"

    ACTIONS: ClassVar[tuple[str, ...]] = (
        "APPEND",
        "APPEND_BATCH",
        "ATTACH",
        "REMOVE",
        "REORDER",
        "REORDER_BATCH",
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

        if action == "ATTACH":
            parent_list = payload.get("parentList")
            if not isinstance(parent_list, list) or not parent_list:
                raise ValueError("parentList must be a non-empty list")
            parent_set = set()
            for parent in parent_list:
                if not isinstance(parent, dict) or parent.get("type") not in self.PARENT_TYPES:
                    raise ValueError("Invalid parent")
                key = "ROOT" if parent["type"] == "ROOT" else parent.get("archiveId")
                if not isinstance(key, str) or not key or key in parent_set:
                    raise ValueError("Invalid or duplicate parent")
                parent_set.add(key)
            self._validate_child_list(payload.get("childArchiveIdList"))
            if parent_set.intersection(payload["childArchiveIdList"]):
                raise ValueError("Cannot contain self")
            return

        parent_type = payload.get("parentType")
        if parent_type not in self.PARENT_TYPES:
            raise ValueError(f"Unsupported parentType: {parent_type}")

        if parent_type == "ARCHIVE" and not payload.get("parentId"):
            raise ValueError("parentId is required when parentType is ARCHIVE")

        if action in ("APPEND", "REMOVE", "REORDER") and not payload.get("childId"):
            raise ValueError("childId is required")

        if action == "APPEND_BATCH":
            self._validate_child_list(payload.get("childIdList"))

        if action == "REORDER":
            self._validate_reorder(payload)

        if action == "REORDER_BATCH":
            self._validate_reorder_batch(payload)

    @staticmethod
    def _validate_child_list(child_id_list: Any) -> None:
        if not isinstance(child_id_list, list) or not child_id_list:
            raise ValueError("Expected a non-empty child list")
        if any(not isinstance(item, str) or not item for item in child_id_list):
            raise ValueError("Invalid child ID")
        if len(child_id_list) != len(set(child_id_list)):
            raise ValueError("Duplicate child ID")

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

    @staticmethod
    def _validate_reorder_batch(payload: dict[str, Any]) -> None:
        child_id_list = payload.get("orderedChildIdList")

        if not isinstance(child_id_list, list) or not child_id_list:
            raise ValueError("orderedChildIdList must be a non-empty list")

        if any(not isinstance(item, str) or not item for item in child_id_list):
            raise ValueError("orderedChildIdList contains invalid IDs")

        if len(child_id_list) != len(set(child_id_list)):
            raise ValueError("orderedChildIdList contains duplicate IDs")

    async def execute(
        self,
        context: ExecutionContext,
        tx: AsyncManagedTransaction,
    ) -> OperationResult:
        action = context.request.payload["action"]

        if action == "APPEND":
            return await self._append(tx, context.request.payload)

        if action == "APPEND_BATCH":
            payload = context.request.payload
            return await self._attach(
                tx, [{"type": payload["parentType"], "archiveId": payload.get("parentId")}],
                payload["childIdList"],
            )

        if action == "ATTACH":
            payload = context.request.payload
            return await self._attach(tx, payload["parentList"], payload["childArchiveIdList"])

        if action == "REMOVE":
            return await self._remove(tx, context.request.payload)

        if action == "REORDER":
            return await self._reorder(tx, context.request.payload)

        if action == "REORDER_BATCH":
            return await self._reorder_batch(tx, context.request.payload)

        raise NotImplementedError(f"Action is not implemented: {action}")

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
                relationship.position AS position,
                relationship.deletedAt IS NOT NULL AS isDeleted
            ORDER BY relationship.position, child.id
            """
            parameters = {"singletonKey": "ROOT"}

        else:
            query = """
            MATCH (parent:Archive {id: $parentId})
                  -[relationship:CONTAINS]->(child:Archive)
            RETURN
                child.id AS childId,
                relationship.position AS position,
                relationship.deletedAt IS NOT NULL AS isDeleted
            ORDER BY relationship.position, child.id
            """
            parameters = {"parentId": payload["parentId"]}

        result = await tx.run(query, parameters)

        return [
            {
                "childId": record["childId"],
                "position": record["position"],
                "isDeleted": record["isDeleted"],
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

    async def _attach(
        self,
        tx: AsyncManagedTransaction,
        parent_list: list[dict[str, Any]],
        child_id_list: list[str],
    ) -> OperationResult:
        for parent in sorted(parent_list, key=lambda item: item.get("archiveId") or ""):
            await lock_parent(tx, parent["type"], parent.get("archiveId"))

        # For a complete parent × child product, every cycle containing a
        # new edge has an old (possibly zero-length) child -> parent segment.
        # The reverse of that segment is itself in this batch. Include deleted
        # paths too, since Restore can reactivate them later.
        result = await tx.run(
            """
            UNWIND $parentList AS entry
            CALL (entry) {
                MATCH (p:Root {singletonKey:"ROOT"}) WHERE entry.type = "ROOT"
                RETURN p
                UNION
                MATCH (p:Archive {id:entry.archiveId}) WHERE entry.type = "ARCHIVE"
                RETURN p
            }
            UNWIND $childIdList AS childId
            MATCH (c:Archive {id:childId})
            WHERE (c:Work OR c:Series OR c:Collection)
              AND (p:Root OR p:Collection OR (p:Series AND c:Work))
              AND all(n IN [p,c] WHERE
                  NOT EXISTS { MATCH ()-[:CONTAINS]->(n) }
                  OR EXISTS { MATCH ()-[r:CONTAINS]->(n) WHERE r.deletedAt IS NULL })
              AND NOT EXISTS { MATCH (c)-[:CONTAINS*0..]->(p) }
              AND NOT EXISTS { MATCH (p)-[d:CONTAINS]->(c) WHERE d.deletedAt IS NOT NULL }
            RETURN count(*) AS validCount
            """,
            parentList=parent_list,
            childIdList=child_id_list,
        )
        record = await result.single(strict=True)
        if record["validCount"] != len(parent_list) * len(child_id_list):
            raise ValueError("Invalid, deleted or cyclic Archive placement")

        result_list = []
        for parent in parent_list:
            item_list = await append_locked_batch(
                tx, parent["type"], parent.get("archiveId"), child_id_list
            )
            result_list.extend({"parent": parent, **item} for item in item_list)
        return OperationResult(
            records=result_list,
            metadata={
                "createdCount": sum(item["created"] for item in result_list),
                "existingCount": sum(not item["created"] for item in result_list),
            },
        )

    async def _remove(
        self,
        tx: AsyncManagedTransaction,
        payload: dict[str, Any],
    ) -> OperationResult:
        await lock_parent(tx, payload["parentType"], payload.get("parentId"))

        if payload["parentType"] == "ROOT":
            query = """
            MATCH (parent:Root {singletonKey: $singletonKey})
                  -[relationship:CONTAINS]->
                  (child:Archive {id: $childId})
            SET parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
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
            SET parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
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
        await lock_parent(tx, payload["parentType"], payload.get("parentId"))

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
            SET parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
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
            SET parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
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

    async def _reorder_batch(
        self,
        tx: AsyncManagedTransaction,
        payload: dict[str, Any],
    ) -> OperationResult:
        parent = await lock_parent(tx, payload["parentType"], payload.get("parentId"))
        expected_revision = payload.get("expectedCollectionRevision")
        if expected_revision is not None and expected_revision != str(
            parent.get("_collectionRevision", 1)
        ):
            raise ValueError("ARCHIVE_ORDER_STALE")

        children = await self._get_children(tx, payload)

        # 前端只提交可見 Archive。
        visible_children = [item for item in children if not item["isDeleted"]]

        original_ids = [item["childId"] for item in visible_children]
        ordered_ids = payload["orderedChildIdList"]

        if len(ordered_ids) != len(set(ordered_ids)):
            raise ValueError("Duplicate Archive IDs are not allowed")

        if len(original_ids) != len(ordered_ids):
            raise ValueError("Archive collection has changed")

        if set(original_ids) != set(ordered_ids):
            raise ValueError("Archive collection membership has changed")

        if original_ids == ordered_ids:
            return OperationResult(
                metadata={"reordered": False, "updatedCount": 0},
            )

        position_map = {item["childId"]: item["position"] for item in visible_children}

        # 依照 deleted Archive 的原始位置建立區間。
        # 注意：區間只限制 position 的產生範圍，
        # 不限制 Archive ID 必須留在原本的區間。
        segments: list[dict[str, Any]] = []
        current_ids: list[str] = []
        left_anchor: str | None = None

        for item in children:
            if item["isDeleted"]:
                segments.append(
                    {
                        "ids": current_ids,
                        "leftAnchor": left_anchor,
                        "rightAnchor": item["position"],
                    }
                )

                current_ids = []
                left_anchor = item["position"]
            else:
                current_ids.append(item["childId"])

        segments.append(
            {
                "ids": current_ids,
                "leftAnchor": left_anchor,
                "rightAnchor": None,
            }
        )

        updates: list[dict[str, str]] = []

        # 依照各區間原本的數量，分配新的可見順序。
        offset = 0

        for segment in segments:
            original_segment_ids = segment["ids"]
            count = len(original_segment_ids)

            ordered_segment_ids = ordered_ids[offset : offset + count]
            offset += count

            if not ordered_segment_ids:
                continue

            original_index = {
                child_id: index for index, child_id in enumerate(original_segment_ids)
            }

            # 只有原本就在這個 position 區間內的 Archive，
            # 才有資格保留原本的 position。
            eligible_ids = [
                child_id
                for child_id in ordered_segment_ids
                if child_id in original_index
            ]

            sequence = [original_index[child_id] for child_id in eligible_ids]

            keep_indices = longest_increasing_subsequence_indices(
                sequence,
            )

            keep_ids = {eligible_ids[index] for index in keep_indices}

            index = 0

            while index < count:
                if ordered_segment_ids[index] in keep_ids:
                    index += 1
                    continue

                start = index

                while index < count and ordered_segment_ids[index] not in keep_ids:
                    index += 1

                end = index

                # 前一個保留的 Archive，或左側 deleted anchor。
                lower = (
                    position_map[ordered_segment_ids[start - 1]]
                    if start > 0
                    else segment["leftAnchor"]
                )

                # 下一個保留的 Archive，或右側 deleted anchor。
                upper = (
                    position_map[ordered_segment_ids[end]]
                    if end < count
                    else segment["rightAnchor"]
                )

                child_id_list = ordered_segment_ids[start:end]

                position_list = generate_positions(
                    count=len(child_id_list),
                    lower=lower,
                    upper=upper,
                )

                updates.extend(
                    {
                        "childId": child_id,
                        "position": position,
                    }
                    for child_id, position in zip(
                        child_id_list,
                        position_list,
                        strict=True,
                    )
                )

        if offset != len(ordered_ids):
            raise ValueError("Invalid Archive ordering")

        if not updates:
            return OperationResult(
                metadata={"reordered": False, "updatedCount": 0},
            )

        if payload["parentType"] == "ROOT":
            query = """
            MATCH (parent:Root {singletonKey: $singletonKey})
            SET parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
            WITH parent
            UNWIND $updates AS item

            MATCH (parent)-[relationship:CONTAINS]->
                (child:Archive {id: item.childId})
            WHERE relationship.deletedAt IS NULL

            SET relationship.position = item.position

            RETURN child.id AS childId, relationship.position AS position
            """

            parameters = {
                "singletonKey": "ROOT",
                "updates": updates,
            }
        else:
            query = """
            MATCH (parent:Archive {id: $parentId})
            SET parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
            WITH parent
            UNWIND $updates AS item

            MATCH (parent)-[relationship:CONTAINS]->
                (child:Archive {id: item.childId})
            WHERE relationship.deletedAt IS NULL

            SET relationship.position = item.position
            
            RETURN child.id AS childId, relationship.position AS position
            """

            parameters = {
                "parentId": payload["parentId"],
                "updates": updates,
            }

        result = await tx.run(query, parameters)
        updated = [record async for record in result]

        if len(updated) != len(updates):
            raise ValueError("Failed to update all Archive positions")

        return OperationResult(
            records=[
                {
                    "childId": record["childId"],
                    "position": record["position"],
                }
                for record in updated
            ],
            metadata={
                "reordered": True,
                "updatedCount": len(updated),
            },
        )
