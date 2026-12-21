import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";

export async function resolveEquivalentConceptMap(conceptIdList: string[]) {
    const memberMap = new Map(conceptIdList.map((id) => [id, new Set([id])]));
    if (!memberMap.size) return memberMap;
    const { records } = await driver.executeQuery(
        `
 MATCH (c:Concept)-[:MEMBER_OF]->(:EquivalenceGroup)<-[:MEMBER_OF]-(m:Concept)
 WHERE c.id IN $conceptIdList AND NOT c:Delete AND NOT m:Delete
 RETURN c.id AS seed, m.id AS member`,
        { conceptIdList },
        { database: "neo4j" },
    );
    for (const record of records)
        memberMap.get(record.get("seed"))?.add(record.get("member"));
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
 MATCH (c:Concept {id:$conceptId}) WHERE NOT c:Delete
 OPTIONAL MATCH (c)-[:MEMBER_OF]->(g:EquivalenceGroup)<-[:MEMBER_OF]-(m:Concept)
 WHERE NOT m:Delete
 RETURN g.id AS groupId, m.id AS id, EXISTS { MATCH (c)-[:EQUIVALENT_TO]-(m) } AS direct
 `,
        { conceptId },
        { database: "neo4j" },
    );
    const directMap = new Map(
        records.map((row) => [
            row.get("id") as string,
            row.get("direct") as boolean,
        ]),
    );
    const memberList = await prisma.concept.findMany({
        where: {
            id: { in: [...directMap.keys()].filter(Boolean) },
            deletedAt: null,
        },
        select: { id: true, name: true },
        orderBy: { id: "asc" },
    });
    return {
        conceptId,
        groupId: (records[0]?.get("groupId") ?? null) as string | null,
        memberList: memberList.map((member) => ({
            ...member,
            direct: directMap.get(member.id) === true,
        })),
    };
}
