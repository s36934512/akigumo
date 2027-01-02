from ..core.context import GraphContext, Row
from ..core.errors import Code
from ..entity_state import Entity, EntityStateManager, StateChange
from .equivalence import delete_equivalence
from .statement import publish_statements, statement_id
from .validation import validate_entities


async def create_concepts(ctx: GraphContext, item_list: list[Row]) -> None:
    change_list = [
        StateChange(
            Entity(item["conceptId"], "Concept"),
            item["stateId"],
            item["name"],
            item["stateCreatedAt"],
        )
        for item in item_list
    ]
    projections = [
        {
            "conceptId": change.entity.id,
            "stateCreatedAt": change.projection()["createdAt"],
        }
        for change in change_list
    ]
    await ctx.write(
        """
        UNWIND $batch AS item
        WITH item WHERE NOT EXISTS { MATCH (:Concept {id:item.conceptId}) }
        CREATE (c:Concept {id:item.conceptId, createdAt:datetime(item.stateCreatedAt)})
        RETURN count(c)
    """,
        projections,
        Code.ENTITY_STATE_CONFLICT,
    )
    await EntityStateManager(ctx).apply(change_list)


async def delete_concepts(ctx: GraphContext, id_list: list[str]) -> list[str]:
    await validate_entities(ctx, set(), set(id_list))
    await delete_equivalence(ctx.transaction, id_list)
    result = await ctx.read(
        """
        UNWIND $ids AS id MATCH (c:Concept {id:id})
        OPTIONAL MATCH (a:Archive)-[r:HAS_CONCEPT]->(c)
        DELETE r RETURN DISTINCT a.id AS aid
    """,
        ids=id_list,
    )
    # Retire statements involving the deleted subject, key or value. Preserve other values.
    touched = await ctx.read(
        """
        UNWIND $ids AS id MATCH (:Concept {id:id})-[:WITH|ABOUT_KEY]-(s:Statement)
        WHERE NOT s:Delete AND s.validTo IS NULL
        WITH DISTINCT s
        MATCH (owner)-[:WITH]->(s)-[:ABOUT_KEY]->(k:Concept)
        OPTIONAL MATCH (s)-[:WITH]->(v:Concept) WHERE NOT v.id IN $ids AND NOT v:Delete
        WITH s,owner,k,collect(DISTINCT v.id) AS keep
        SET s.validTo=$now,s.supersededByOperationId=$op
        RETURN owner.id AS id, CASE WHEN owner:Archive THEN owner.id END AS aid,
               CASE WHEN owner:Archive THEN 'Archive' ELSE 'Concept' END AS kind,
               k.id AS key,keep
    """,
        ids=id_list,
        now=ctx.timestamp,
        op=ctx.operation_id,
    )
    deleted_set = set(id_list)
    await publish_statements(
        ctx,
        [
            {
                "id": r["id"],
                "kind": r["kind"],
                "key": r["key"],
                "values": sorted(r["keep"]),
                "statement": statement_id(),
                "op": ctx.operation_id,
            }
            for r in touched
            if r["keep"]
            and r["key"] not in deleted_set
            and (r["kind"] == "Archive" or r["id"] not in deleted_set)
        ],
    )
    await ctx.write(
        """UNWIND $batch AS item MATCH (c:Concept {id:item.id})
        WHERE NOT c:Delete SET c:Delete RETURN count(c)""",
        [{"id": i} for i in id_list],
    )
    return sorted({r["aid"] for r in result + touched if r["aid"]})
