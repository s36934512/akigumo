import { z } from "zod";
import { findConcept } from "../../ontology-resolver/ontology-resolver.repository.js";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { isActiveNode } from "#app/modules/graph/cypher/node.js";
import type { ManagedTransaction } from "neo4j-driver";

export async function resolveEquivalentConceptMap(
    conceptIdList: string[],
    tx?: ManagedTransaction,
) {
    const memberMap = new Map(conceptIdList.map((id) => [id, new Set([id])]));
    if (!memberMap.size) {
        return memberMap;
    }
    const query = `
 MATCH (c:Concept)-[:MEMBER_OF]->(:EquivalenceGroup)<-[:MEMBER_OF]-(m:Concept)
 WHERE c.id IN $conceptIdList AND ${isActiveNode("c")} AND ${isActiveNode("m")}
 RETURN c.id AS seed, m.id AS member`;
    const { records } = tx
        ? await tx.run(query, { conceptIdList })
        : await driver.executeQuery(
              query,
              { conceptIdList },
              { database: "neo4j" },
          );
    for (const record of records) {
        memberMap.get(record.get("seed"))?.add(record.get("member"));
    }
    return memberMap;
}

export async function resolveEquivalentConceptIdList(conceptIdList: string[]) {
    const memberMap = await resolveEquivalentConceptMap(conceptIdList);
    return [
        ...new Set(Array.from(memberMap.values()).flatMap((set) => [...set])),
    ].sort();
}

export async function getEquivalence(conceptId: string) {
    const { records } = await driver.executeQuery(
        `
 MATCH (c:Concept {id:$conceptId}) WHERE ${isActiveNode("c")}
 OPTIONAL MATCH (c)-[:MEMBER_OF]->(g:EquivalenceGroup)<-[:MEMBER_OF]-(m:Concept)
 WHERE ${isActiveNode("m")}
 RETURN g.id AS groupId, m.id AS id, EXISTS { MATCH (c)-[:EQUIVALENT_TO]-(m) } AS direct
 `,
        { conceptId },
        { database: "neo4j" },
    );
    const directMap = new Map(
        records.map((row) => [
            z.uuid().nullable().parse(row.get("id")),
            z.boolean().parse(row.get("direct")),
        ]),
    );
    const memberList = await findConcept(
        [...directMap.keys()].filter((id) => id !== null),
    );
    return {
        conceptId,
        groupId: z
            .uuid()
            .nullable()
            .parse(records[0]?.get("groupId") ?? null),
        memberList: memberList.map((member) => ({
            id: member.id,
            name: member.name,
            direct: directMap.get(member.id) === true,
        })),
    };
}
