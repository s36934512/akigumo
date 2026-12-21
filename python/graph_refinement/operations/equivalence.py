"""Maintain the projection under ordered Concept write locks."""
from collections import defaultdict
from uuid import uuid4
from zlib import crc32

from graph_refinement.core.context import OperationResult
from graph_refinement.core.operation import BaseOperation


class ScopeChanged(Exception):
    pass


async def resolve_scope(tx, seed_list):
    if seed_list is None:
        result = await tx.run("MATCH (c:Concept) RETURN c.id AS id ORDER BY id")
        return await result.value()
    result = await tx.run("""
        MATCH (c:Concept)-[:MEMBER_OF]->(:EquivalenceGroup)<-[:MEMBER_OF]-(m:Concept)
        WHERE c.id IN $seed
        RETURN DISTINCT m.id AS id
    """, seed=seed_list)
    return sorted(set(seed_list).union(await result.value()))


async def lock_scope(tx, seed_list):
    # Every writer enters one maintenance gate before taking Concept locks.
    # Maintenance acquires all gates, including those for newly created Concepts.
    gate_list = list(range(64)) if seed_list is None else [
        crc32(min(seed_list).encode()) % 64
    ]
    await (await tx.run("""
        UNWIND $gates AS id
        WITH id ORDER BY id
        MERGE (gate:EquivalenceGate {id:id})
        SET gate.locked = true REMOVE gate.locked
    """, gates=gate_list)).consume()
    scope = await resolve_scope(tx, seed_list)
    await (await tx.run("""
        MATCH (c:Concept) WHERE c.id IN $scope
        WITH c ORDER BY c.id
        SET c._equivalenceLock = true REMOVE c._equivalenceLock
    """, scope=scope)).consume()
    if scope != await resolve_scope(tx, seed_list):
        raise ScopeChanged()
    return scope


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


async def project_groups(tx, scope, check=False):
    scope_set = set(scope) if scope is not None else None
    source = ("MATCH (a:Concept)" if scope is None else
              "UNWIND $scope AS id MATCH (a:Concept {id:id})")
    result = await tx.run(source + """
        MATCH (a)-[:EQUIVALENT_TO]->(b:Concept)
        RETURN a.id, b.id, a:Delete OR b:Delete
    """, scope=scope)
    edge_list = []
    for a, b, deleted in await result.values():
        if deleted or a >= b or (scope_set is not None and b not in scope_set):
            raise ValueError("Invalid direct equivalence")
        edge_list.append((a, b))
    if len(set(edge_list)) != len(edge_list):
        raise ValueError("Duplicate direct equivalence")
    component_list = compute_components(edge_list)
    group_source = ("MATCH (g:EquivalenceGroup)" if scope is None else """
        MATCH (m:Concept)-[:MEMBER_OF]->(g:EquivalenceGroup)
        WHERE m.id IN $scope
        WITH DISTINCT g
    """)
    result = await tx.run(group_source + """
        OPTIONAL MATCH (c)-[:MEMBER_OF]->(g)
        RETURN g.id, collect(c.id)
    """, scope=scope)
    group_map = {key: sorted(value) for key, value in await result.values()}
    if check:
        return sorted(group_map.values()) == component_list
    owner_map = {member: key for key in sorted(group_map)
                 for member in group_map[key]}
    used_set = set()
    row_list = []
    for member_list in component_list:
        candidate_set = {owner_map[m] for m in member_list if m in owner_map} - used_set
        key = min(candidate_set) if candidate_set else str(uuid4())
        used_set.add(key)
        row_list.append({"id": key, "members": member_list})
    await tx.run("""
        MATCH (g:EquivalenceGroup) WHERE g.id IN $obsolete DETACH DELETE g
    """, obsolete=list(group_map.keys() - used_set))
    await tx.run("""
        MATCH ()-[r:MEMBER_OF]->(g:EquivalenceGroup) WHERE g.id IN $used DELETE r
    """, used=list(used_set))
    await tx.run("""
        UNWIND $rows AS row
        MERGE (g:EquivalenceGroup {id: row.id})
        ON CREATE SET g.createdAt = datetime()
        SET g.updatedAt = datetime(), g.revision = coalesce(g.revision, 0) + 1
        WITH g, row
        UNWIND row.members AS id
        MATCH (c:Concept {id:id})
        CREATE (c)-[:MEMBER_OF {conceptId:id}]->(g)
    """, rows=row_list)
    return True


async def maintain_projection(tx, rebuild=False):
    await lock_scope(tx, None)
    invalid = await (await tx.run("""
        MATCH (a)-[:EQUIVALENT_TO]->(b)
        WHERE NOT a:Concept OR NOT b:Concept OR a.id IS NULL OR b.id IS NULL
        RETURN count(*)
    """)).single(strict=True)
    if invalid[0]:
        raise ValueError("Invalid equivalence endpoint")
    if rebuild:
        await tx.run("MATCH ()-[r:MEMBER_OF]->() DELETE r")
        await tx.run("MATCH (g:EquivalenceGroup) DETACH DELETE g")
        await project_groups(tx, None)
    invalid = await (await tx.run("""
        MATCH (g:EquivalenceGroup)
        WHERE g.id IS NULL OR g.createdAt IS NULL OR g.updatedAt IS NULL
            OR coalesce(g.revision,0) < 1
        RETURN count(*) AS total
        UNION ALL
        MATCH (a)-[r:MEMBER_OF]->(b)
        WHERE NOT a:Concept OR NOT b:EquivalenceGroup OR a:Delete OR a.id IS NULL
            OR r.conceptId IS NULL OR r.conceptId <> a.id
        RETURN count(*) AS total
    """)).value()
    valid = not any(invalid) and await project_groups(tx, None, check=True)
    if rebuild and not valid:
        raise ValueError("Projection rebuild failed validation")
    return valid


async def delete_equivalence(tx, seed_list):
    scope = await lock_scope(tx, seed_list)
    await tx.run("""
        MATCH (c:Concept)-[r:EQUIVALENT_TO]-() WHERE c.id IN $seed DELETE r
    """, seed=seed_list)
    await project_groups(tx, scope)


class ConceptEquivalenceOperation(BaseOperation):
    operation = "CONCEPT_EQUIVALENCE"
    REQUIRED_FIELDS = ("sourceId", "targetId")

    def validate(self, payload):
        self.validate_batch(payload)
        if payload.get("action") not in ("add", "remove"):
            raise ValueError("Invalid action")
        if any(row["sourceId"] == row["targetId"] for row in payload["itemList"]):
            raise ValueError("Self equivalence is implicit")

    async def execute(self, context, tx):
        request = context.request
        receipt = await (await tx.run("""
            MERGE (op:EquivalenceOperation {id:$id})
            RETURN op.affected AS affected
        """, id=request.workflow_id)).single(strict=True)
        scope = receipt["affected"]
        if scope is None:
            pair_set = {tuple(sorted((row["sourceId"], row["targetId"])))
                        for row in request.payload["itemList"]}
            seed_list = sorted({item for pair in pair_set for item in pair})
            scope = await lock_scope(tx, seed_list)
            count = await (await tx.run("""
                MATCH (c:Concept) WHERE c.id IN $seed AND NOT c:Delete
                RETURN count(c)
            """, seed=seed_list)).single(strict=True)
            if count[0] != len(seed_list):
                raise ValueError("Unknown or deleted Concept")
            mutation = ("MERGE (a)-[r:EQUIVALENT_TO]->(b) ON CREATE SET r.pair=row.key"
                        if request.payload["action"] == "add" else
                        "MATCH (a)-[r:EQUIVALENT_TO]->(b) DELETE r")
            result = await tx.run("""
                UNWIND $rows AS row
                MATCH (a:Concept {id:row.a}), (b:Concept {id:row.b})
            """ + mutation, rows=[dict(a=a, b=b, key=f"{a}:{b}") for a, b in sorted(pair_set)])
            if (await result.consume()).counters.contains_updates:
                await project_groups(tx, scope)
            await tx.run("MATCH (op:EquivalenceOperation {id:$id}) SET op.affected=$scope",
                         id=request.workflow_id, scope=scope)
        return OperationResult(records=[{"equivalence": scope}])
