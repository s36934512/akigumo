from uuid import uuid4

from ..core.context import GraphContext, Row
from ..core.errors import Code, GraphError, require
from .validation import validate_entities


def statement_id() -> str:
    # The ontology API accepts decimal statement IDs, including for retireStatementId.
    return str(uuid4().int)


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
