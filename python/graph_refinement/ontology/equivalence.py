"""Equivalence projection. All callers hold the global Root lock."""

from collections import defaultdict
from uuid import uuid4

from neo4j import AsyncManagedTransaction

from ..core.context import GraphContext
from ..core.errors import Code, GraphError, require
from ..core.revision import lock_graph


async def resolve_scope(tx: AsyncManagedTransaction, seed_list: list[str]) -> list[str]:
    result = await tx.run(
        """
        MATCH (c:Concept)-[:MEMBER_OF]->(:EquivalenceGroup)<-[:MEMBER_OF]-(m:Concept)
        WHERE c.id IN $seed
        RETURN DISTINCT m.id AS id
    """,
        seed=seed_list,
    )
    return sorted(set(seed_list).union(await result.value()))


def compute_components(edge_list):
    adjacency_map = defaultdict(set)
    for a, b in edge_list:
        adjacency_map[a].add(b)
        adjacency_map[b].add(a)
    component_list = []
    for start in sorted(adjacency_map):
        if start not in adjacency_map:
            continue
        stack = [start]
        member_list = []
        while stack:
            node = stack.pop()
            if node in adjacency_map:
                member_list.append(node)
                stack.extend(adjacency_map.pop(node))
        component_list.append(sorted(member_list))
    return component_list


async def project_groups(
    tx: AsyncManagedTransaction, scope: list[str] | None, check: bool = False
) -> bool:
    scope_set = set(scope) if scope is not None else None
    source = (
        "MATCH (a:Concept)"
        if scope is None
        else "UNWIND $scope AS id MATCH (a:Concept {id:id})"
    )
    result = await tx.run(
        source
        + """
        MATCH (a)-[:EQUIVALENT_TO]->(b:Concept)
        RETURN a.id, b.id, a:Delete OR b:Delete
    """,
        scope=scope,
    )
    edge_list = []
    for a, b, deleted in await result.values():
        if deleted or a >= b or (scope_set is not None and b not in scope_set):
            raise GraphError(
                Code.GRAPH_INVARIANT_VIOLATION, reason="Invalid direct equivalence"
            )
        edge_list.append((a, b))
    if len(set(edge_list)) != len(edge_list):
        raise GraphError(
            Code.GRAPH_INVARIANT_VIOLATION, reason="Duplicate direct equivalence"
        )
    component_list = compute_components(edge_list)
    group_source = (
        "MATCH (g:EquivalenceGroup)"
        if scope is None
        else """
        MATCH (m:Concept)-[:MEMBER_OF]->(g:EquivalenceGroup)
        WHERE m.id IN $scope
        WITH DISTINCT g
    """
    )
    result = await tx.run(
        group_source
        + """
        OPTIONAL MATCH (c)-[:MEMBER_OF]->(g)
        RETURN g.id, collect(c.id)
    """,
        scope=scope,
    )
    group_map = {key: sorted(value) for key, value in await result.values()}
    if check:
        return sorted(group_map.values()) == component_list
    owner_map = {member: key for key in sorted(group_map) for member in group_map[key]}
    used_set = set()
    row_list = []
    for member_list in component_list:
        candidate_set = {owner_map[m] for m in member_list if m in owner_map} - used_set
        key = min(candidate_set) if candidate_set else str(uuid4())
        used_set.add(key)
        row_list.append({"id": key, "members": member_list})
    await tx.run(
        """
        MATCH (g:EquivalenceGroup) WHERE g.id IN $obsolete DETACH DELETE g
    """,
        obsolete=list(group_map.keys() - used_set),
    )
    await tx.run(
        """
        MATCH ()-[r:MEMBER_OF]->(g:EquivalenceGroup) WHERE g.id IN $used DELETE r
    """,
        used=list(used_set),
    )
    await tx.run(
        """
        UNWIND $rows AS row
        MERGE (g:EquivalenceGroup {id: row.id})
        ON CREATE SET g.createdAt = datetime()
        SET g.updatedAt = datetime(), g.revision = coalesce(g.revision, 0) + 1
        WITH g, row
        UNWIND row.members AS id
        MATCH (c:Concept {id:id})
        CREATE (c)-[:MEMBER_OF {conceptId:id}]->(g)
    """,
        rows=row_list,
    )
    return True


async def maintain_projection(
    tx: AsyncManagedTransaction, rebuild: bool = False
) -> bool:
    await lock_graph(tx)
    invalid = await (
        await tx.run("""
        MATCH (a)-[:EQUIVALENT_TO]->(b)
        WHERE NOT a:Concept OR NOT b:Concept OR a.id IS NULL OR b.id IS NULL
        RETURN count(*)
    """)
    ).single(strict=True)
    if invalid[0]:
        raise GraphError(
            Code.GRAPH_INVARIANT_VIOLATION, reason="Invalid equivalence endpoint"
        )
    if rebuild:
        await tx.run("MATCH ()-[r:MEMBER_OF]->() DELETE r")
        await tx.run("MATCH (g:EquivalenceGroup) DETACH DELETE g")
        await project_groups(tx, None)
    invalid = await (
        await tx.run("""
        MATCH (g:EquivalenceGroup)
        WHERE g.id IS NULL OR g.createdAt IS NULL OR g.updatedAt IS NULL
            OR coalesce(g.revision,0) < 1
        RETURN count(*) AS total
        UNION ALL
        MATCH (a)-[r:MEMBER_OF]->(b)
        WHERE NOT a:Concept OR NOT b:EquivalenceGroup OR a:Delete OR a.id IS NULL
            OR r.conceptId IS NULL OR r.conceptId <> a.id
        RETURN count(*) AS total
    """)
    ).value()
    valid = not any(invalid) and await project_groups(tx, None, check=True)
    if rebuild and not valid:
        raise GraphError(
            Code.GRAPH_INVARIANT_VIOLATION,
            reason="Projection rebuild failed validation",
        )
    return valid


async def delete_equivalence(tx: AsyncManagedTransaction, seed_list: list[str]) -> None:
    scope = await resolve_scope(tx, seed_list)
    await tx.run(
        """
        MATCH (c:Concept)-[r:EQUIVALENT_TO]-() WHERE c.id IN $seed DELETE r
    """,
        seed=seed_list,
    )
    await project_groups(tx, scope)
    require(await project_groups(tx, scope, check=True))


async def update_equivalence(
    ctx: GraphContext, pair_set: set[tuple[str, str]], add: bool
) -> list[str]:
    tx = ctx.transaction
    seed_list = sorted({item for pair in pair_set for item in pair})
    scope = await resolve_scope(tx, seed_list)
    active = await ctx.read(
        """
        UNWIND $ids AS id MATCH (c:Concept {id:id})-[h:HAS_STATE]->(:EntityState)
        WHERE NOT c:Delete AND h.validToRevision IS NULL RETURN id
    """,
        ids=seed_list,
    )
    require(sorted(r["id"] for r in active) == seed_list, Code.ENTITY_STATE_CONFLICT)
    mutation = (
        "MERGE (a)-[r:EQUIVALENT_TO]->(b) ON CREATE SET r.pair=row.key"
        if add
        else "MATCH (a)-[r:EQUIVALENT_TO]->(b) DELETE r"
    )
    result = await tx.run(
        """
        UNWIND $rows AS row
        MATCH (a:Concept {id:row.a}), (b:Concept {id:row.b})
    """
        + mutation,
        rows=[{"a": a, "b": b, "key": f"{a}:{b}"} for a, b in sorted(pair_set)],
    )
    if (await result.consume()).counters.contains_updates:
        ctx.changed = True
        await project_groups(tx, scope)
    require(await project_groups(tx, scope, check=True))
    return scope
