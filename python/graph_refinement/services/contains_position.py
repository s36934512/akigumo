from typing import Any

from fractional_indexing import generate_key_between
from neo4j import AsyncManagedTransaction
from neo4j.graph import Node


async def lock_parent(
    tx: AsyncManagedTransaction,
    parent_type: str,
    parent_id: str | None,
) -> Node:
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
        parameters = {"parentId": parent_id}

    result = await tx.run(query, parameters)
    record = await result.single()

    if record is None:
        raise ValueError(f"Parent not found: {parent_type}")

    return record["parent"]


async def _get_children(
    tx: AsyncManagedTransaction,
    parent_type: str,
    parent_id: str | None,
) -> list[dict[str, Any]]:
    if parent_type == "ROOT":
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
        parameters = {"parentId": parent_id}

    result = await tx.run(query, parameters)

    return [
        {
            "childId": record["childId"],
            "position": record["position"],
        }
        async for record in result
    ]


async def append_contains(
    tx: AsyncManagedTransaction,
    parent_type: str,
    parent_id: str | None,
    child_id: str,
    *,
    revision: int | None = None,
) -> dict[str, Any]:
    parent = await lock_parent(tx, parent_type, parent_id)

    if revision is not None and parent.labels & {"Delete", "FileContainer"}:
        raise ValueError("Invalid Archive parent")

    result_list = await append_locked_batch(
        tx, parent_type, parent_id, [child_id], revision=revision
    )

    return result_list[0]


async def append_contains_batch(
    tx: AsyncManagedTransaction,
    parent_type: str,
    parent_id: str | None,
    child_id_list: list[str],
) -> list[dict[str, Any]]:
    if not child_id_list:
        return []
    await lock_parent(tx, parent_type, parent_id)
    return await append_locked_batch(tx, parent_type, parent_id, child_id_list)


async def append_locked_batch(
    tx: AsyncManagedTransaction,
    parent_type: str,
    parent_id: str | None,
    child_id_list: list[str],
    *,
    revision: int | None = None,
) -> list[dict[str, Any]]:
    children = await _get_children(tx, parent_type, parent_id)

    position_map = {item["childId"]: item["position"] for item in children}

    result_list = []
    new_list = []
    lower = next(
        (item["position"] for item in reversed(children) if item["position"]), None
    )
    for child_id in child_id_list:
        created = child_id not in position_map
        if created:
            lower = generate_key_between(lower, None)
            position_map[child_id] = lower
        item = {
            "childId": child_id,
            "position": position_map[child_id],
            "created": created,
        }
        result_list.append(item)
        if created:
            new_list.append(item)

    if new_list:
        # Allocate keys in request order, then write once per locked parent.
        parent_match = (
            'MATCH (parent:Root {singletonKey: "ROOT"})'
            if parent_type == "ROOT"
            else "MATCH (parent:Archive {id: $parentId})"
        )
        result = await tx.run(
            parent_match
            + """
            UNWIND $newList AS item
            MATCH (child:Archive {id: item.childId})
            MERGE (parent)-[relationship:CONTAINS]->(child)
            ON CREATE SET relationship.position = item.position,
                relationship.validFromRevision = $revision,
                parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
            RETURN count(relationship) AS matchedCount
            """,
            parentId=parent_id,
            newList=new_list,
            revision=revision,
        )
        record = await result.single(strict=True)
        if record["matchedCount"] != len(new_list):
            raise ValueError("Missing or ambiguous child Archive")

    return result_list
