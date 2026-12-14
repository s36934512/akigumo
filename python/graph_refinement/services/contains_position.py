from typing import Any

from fractional_indexing import generate_key_between
from neo4j import AsyncManagedTransaction


async def _lock_parent(
    tx: AsyncManagedTransaction,
    parent_type: str,
    parent_id: str | None,
) -> None:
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
) -> dict[str, Any]:
    await _lock_parent(tx, parent_type, parent_id)

    children = await _get_children(tx, parent_type, parent_id)

    existing = next(
        (item for item in children if item["childId"] == child_id),
        None,
    )

    if existing is not None:
        return {
            **existing,
            "created": False,
        }

    lower = children[-1]["position"] if children else None
    position = generate_key_between(lower, None)

    if parent_type == "ROOT":
        query = """
        MATCH (parent:Root {singletonKey: $singletonKey})
        MATCH (child:Archive {id: $childId})
        MERGE (parent)-[relationship:CONTAINS]->(child)
        ON CREATE SET relationship.position = $position,
                parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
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
        MATCH (child:Archive {id: $childId})
        MERGE (parent)-[relationship:CONTAINS]->(child)
        ON CREATE SET relationship.position = $position,
                parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
        RETURN
            child.id AS childId,
            relationship.position AS position
        """
        parameters = {
            "parentId": parent_id,
            "childId": child_id,
            "position": position,
        }

    result = await tx.run(query, parameters)
    record = await result.single()

    if record is None:
        raise ValueError(f"Child Archive not found: {child_id}")

    return {
        "childId": record["childId"],
        "position": record["position"],
        "created": True,
    }


async def append_contains_batch(
    tx: AsyncManagedTransaction,
    parent_type: str,
    parent_id: str | None,
    child_id_list: list[str],
) -> list[dict[str, Any]]:
    if not child_id_list:
        return []

    await _lock_parent(tx, parent_type, parent_id)

    children = await _get_children(tx, parent_type, parent_id)

    position_map = {item["childId"]: item["position"] for item in children}

    result_list = []
    lower = children[-1]["position"] if children else None

    for child_id in child_id_list:
        existing_position = position_map.get(child_id)

        if existing_position is not None:
            result_list.append(
                {
                    "childId": child_id,
                    "position": existing_position,
                    "created": False,
                }
            )
            continue

        position = generate_key_between(lower, None)

        if parent_type == "ROOT":
            query = """
            MATCH (parent:Root {singletonKey: $singletonKey})
            MATCH (child:Archive {id: $childId})
            MERGE (parent)-[relationship:CONTAINS]->(child)
            ON CREATE SET relationship.position = $position,
                parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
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
            MATCH (child:Archive {id: $childId})
            MERGE (parent)-[relationship:CONTAINS]->(child)
            ON CREATE SET relationship.position = $position,
                parent._collectionRevision = coalesce(parent._collectionRevision, 1) + 1
            RETURN
                child.id AS childId,
                relationship.position AS position
            """
            parameters = {
                "parentId": parent_id,
                "childId": child_id,
                "position": position,
            }

        result = await tx.run(query, parameters)
        record = await result.single()

        if record is None:
            raise ValueError(f"Child Archive not found: {child_id}")

        item = {
            "childId": record["childId"],
            "position": record["position"],
            "created": True,
        }

        result_list.append(item)
        position_map[child_id] = record["position"]
        lower = record["position"]

    return result_list
