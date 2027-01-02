from uuid import uuid4

from .core.context import GraphContext, Row, check_id
from .core.errors import Code, GraphError, require
from .entity_state import Entity, EntityStateManager, StateChange
from .equivalence_projection import delete_equivalence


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


async def validate_entities(
    ctx: GraphContext, archive_set: set[str], concept_set: set[str]
) -> None:
    result = await ctx.read(
        """
        UNWIND $archives AS id MATCH (a:Archive {id:id})-[h:HAS_STATE]->(:EntityState)
        WHERE NOT a:Trashed AND h.validToRevision IS NULL RETURN id,'Archive' AS kind
        UNION ALL
        UNWIND $concepts AS id MATCH (c:Concept {id:id})-[h:HAS_STATE]->(:EntityState)
        WHERE NOT c:Delete AND h.validToRevision IS NULL RETURN id,'Concept' AS kind
    """,
        archives=sorted(archive_set),
        concepts=sorted(concept_set),
    )
    for kind, expected, code in (
        ("Archive", archive_set, Code.ARCHIVE_NOT_ACTIVE),
        ("Concept", concept_set, Code.ENTITY_STATE_CONFLICT),
    ):
        found = [r["id"] for r in result if r["kind"] == kind]
        require(
            sorted(found) == sorted(expected),
            code,
            entityIdList=sorted(expected - set(found)),
        )


def statement_id() -> str:
    # The ontology API accepts decimal statement IDs, including for retireStatementId.
    return str(uuid4().int)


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


async def update_statements(ctx: GraphContext, task_list: list[Row]) -> list[Row]:
    """Combine edits per subject and key before writing one new statement version."""
    concept_set: set[str] = set()
    archive_set: set[str] = set()
    for task in task_list:
        (concept_set if task["kind"] == "Concept" else archive_set).add(task["id"])
        for pair in task["pairs"]:
            concept_set.add(pair["key"])
            concept_set.update(pair["values"])
    await validate_entities(ctx, archive_set, concept_set)
    current = await ctx.read(
        """
        UNWIND $tasks AS t MATCH (o:Archive|Concept {id:t.id}) WHERE t.kind IN labels(o)
        MATCH (o)-[:WITH]->(s:Statement)-[:ABOUT_KEY]->(k:Concept)
        WHERE NOT s:Delete AND s.validTo IS NULL
        MATCH (s)-[:WITH]->(v:Concept)
        RETURN t.kind AS kind,t.id AS id,k.id AS key,s.id AS statement,collect(v.id) AS vals
    """,
        tasks=task_list,
    )
    old_map = {(r["kind"], r["id"], r["key"]): r for r in current}
    require(len(old_map) == len(current), Code.GRAPH_INVARIANT_VIOLATION)
    by_statement = {(r["kind"], r["id"], r["statement"]): r for r in current}
    close_list = []
    batch = []
    records = []
    for task in task_list:
        kind, aid = task["kind"], task["id"]
        additions = {p["key"]: set(p["values"]) for p in task["pairs"]}
        removal_key = None
        removed = set(task["remove"])
        if task["retire"]:
            prior = by_statement.get((kind, aid, task["retire"]))
            if prior is None:
                raise GraphError(Code.INVALID_OPERATION, statementId=task["retire"])
            if not removed and len(prior["vals"]) == 1:
                removed = set(prior["vals"])
            removal_key = prior["key"]
            require(removed and removed <= set(prior["vals"]), Code.INVALID_OPERATION)
            additions.setdefault(removal_key, set())
        for key, added in additions.items():
            old = old_map.get((kind, aid, key))
            before = set(old["vals"]) if old else set()
            after = (before - removed if key == removal_key else before) | added
            if after == before:
                continue
            if old:
                close_list.append({"id": old["statement"]})
            sid = statement_id() if after else task["retire"]
            records.append(
                dict(
                    statementId=sid,
                    **({"archiveId": aid} if kind == "Archive" else {"conceptId": aid}),
                )
            )
            if after:
                batch.append(
                    {
                        "id": aid,
                        "kind": kind,
                        "key": key,
                        "values": sorted(after),
                        "statement": sid,
                        "op": ctx.operation_id,
                    }
                )
    await ctx.write(
        """UNWIND $batch AS item MATCH (s:Statement {id:item.id}) WHERE s.validTo IS NULL
       SET s.validTo=$timestamp,s.supersededByOperationId=item.op RETURN count(s)""",
        [dict(r, op=ctx.operation_id) for r in close_list],
    )
    await publish_statements(ctx, batch)
    return records


async def publish_statements(ctx: GraphContext, batch: list[Row]) -> None:
    await ctx.write(
        """
        UNWIND $batch AS item MATCH (o:Archive|Concept {id:item.id}) WHERE item.kind IN labels(o)
        MATCH (k:Concept {id:item.key})-[h:HAS_STATE]->(state:EntityState)
        WHERE NOT k:Delete AND h.validToRevision IS NULL
        UNWIND item.values AS id MATCH (v:Concept {id:id}) WHERE NOT v:Delete
        WITH item,o,k,state,collect(v) AS vals WHERE size(vals)=size(item.values)
        CREATE (o)-[:WITH]->(s:Statement {id:item.statement,type:state.name,createdTime:$timestamp,
            validFrom:$timestamp,createdByOperationId:item.op})-[:ABOUT_KEY]->(k)
        FOREACH (v IN vals | CREATE (s)-[:WITH]->(v)) RETURN count(s)
    """,
        batch,
    )
