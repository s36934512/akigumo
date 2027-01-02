from ..core.context import GraphContext, Row, check_id
from ..core.errors import Code, GraphError, require
from .validation import validate_entities


async def associate(ctx: GraphContext, change_list: list[Row]) -> Row:
    archive_set: set[str] = set()
    concept_set: set[str] = set()
    batch = []
    for change in change_list:
        aid = check_id(change.get("archiveId"))
        add = change.get("addConceptIdList")
        remove = change.get("removeConceptIdList")
        if (
            not isinstance(add, list)
            or not isinstance(remove, list)
            or not (add or remove)
            or aid in archive_set
        ):
            raise GraphError(Code.INVALID_OPERATION)
        archive_set.add(aid)
        keys = [check_id(i) for i in add + remove]
        require(len(keys) == len(set(keys)), Code.INVALID_OPERATION)
        concept_set.update(keys)
        batch.extend(
            {"aid": aid, "cid": cid, "add": index < len(add)}
            for index, cid in enumerate(keys)
        )
    await validate_entities(ctx, archive_set, concept_set)
    result = await ctx.transaction.run(
        """
        UNWIND $batch AS item MATCH (a:Archive {id:item.aid}),(c:Concept {id:item.cid})
        OPTIONAL MATCH (a)-[r:HAS_CONCEPT]->(c)
        FOREACH (_ IN CASE WHEN item.add AND r IS NULL THEN [1] ELSE [] END | CREATE (a)-[:HAS_CONCEPT]->(c))
        FOREACH (_ IN CASE WHEN NOT item.add AND r IS NOT NULL THEN [1] ELSE [] END | DELETE r)
    """,
        batch=batch,
    )
    ctx.changed |= (await result.consume()).counters.contains_updates
    return {"archiveIdList": sorted(archive_set), "conceptIdList": sorted(concept_set)}
