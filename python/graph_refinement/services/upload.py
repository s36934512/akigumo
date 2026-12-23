from neo4j import AsyncManagedTransaction
from graph_refinement.cypher import merge_work
from graph_refinement.services.contains_position import lock_parent, append_locked_batch


async def lock_upload_target(tx: AsyncManagedTransaction, target: dict) -> str:
    archive_id = target["archiveId"]
    await lock_parent(tx, "ARCHIVE", archive_id)
    result = await tx.run(
        """
        MATCH (p)-[r:CONTAINS]->(a:Archive {id:$id})
        WHERE r.deletedAt IS NULL AND (p:Archive OR (p:Root AND p.singletonKey="ROOT"))
          AND (($operation="IMPORT_WORK" AND (a:Collection OR a:Series))
            OR ($operation="APPEND_FILES" AND a:Work)
            OR ($operation="NEW_VERSION" AND a:FileContainer))
        RETURN a.id LIMIT 1
        """,
        id=archive_id, operation=target["operation"],
    )
    if not await result.single():
        raise ValueError("Invalid upload target")
    return archive_id


async def lock_upload_layout(tx: AsyncManagedTransaction, layout: dict, first_id: str) -> bool:
    target = layout.get("target")
    if target:
        await lock_upload_target(tx, target)
        match = "MATCH (p:Archive {id:$id})"
    else:
        await lock_parent(tx, "ROOT", None)
        match = 'MATCH (p:Root {singletonKey:"ROOT"})'
    result = await tx.run(
        match + """
        OPTIONAL MATCH (item:Archive {id:$first})
        RETURN toString(coalesce(p._collectionRevision,1)) AS revision,
               item.uploadPlanId AS previous
        """,
        id=target["archiveId"] if target else None,
        first=first_id,
    )
    state = await result.single(strict=True)
    if state["previous"] == layout["planId"]:
        return False
    if state["revision"] != layout["revision"]:
        raise ValueError("Upload target changed after confirmation")
    return True


async def apply_upload_layout(tx: AsyncManagedTransaction, layout: dict, first_id: str) -> None:
    target = layout.get("target")
    target_id = target["archiveId"] if target else None
    await tx.run(
        f"UNWIND $workList AS data {merge_work()}",
        workList=layout["workList"],
    )
    result = await tx.run(
        """
        UNWIND $sourceList AS item
        MATCH (w:Archive:Work {id:item.workId}), (s:Archive:FileContainer {id:item.sourceId})
        MERGE (w)-[:SOURCE_OF]->(s)
        RETURN count(*) AS total
        """,
        sourceList=layout["sourceList"],
    )
    if (await result.single(strict=True))["total"] != len(layout["sourceList"]):
        raise ValueError("Missing source")
    work_set = {work["archiveId"] for work in layout["workList"]}
    for group in layout["groupList"]:
        owner = group["owner"]
        if owner == "target":
            if target:
                expects_work = target["operation"] == "IMPORT_WORK"
                if any((child in work_set) != expects_work for child in group["childList"]):
                    raise ValueError("Invalid target containment")
            await append_locked_batch(tx, "ARCHIVE" if target else "ROOT",
                                      target_id, group["childList"])
        elif owner in work_set:
            await append_locked_batch(tx, "ARCHIVE", owner, group["childList"])
        else:
            raise ValueError("Unexpected child owner")
    await tx.run("MATCH (a:Archive {id:$id}) SET a.uploadPlanId=$plan",
                 id=first_id, plan=layout["planId"])
