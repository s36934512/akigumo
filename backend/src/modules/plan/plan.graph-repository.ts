import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import {
    isActiveContains,
    isActivePlacement,
    matchRoot,
} from "#app/modules/graph/cypher/archive.js";

import type { ImportPlanTarget } from "./plan.payload.schema.js";

const graphSchema = z.object({
    revision: z.string().regex(/^\d+$/),
    archiveList: z.array(
        z.object({
            id: z.uuid(),
            container: z.boolean(),
            ancestor: z.boolean(),
            displayList: z.array(z.object({ revision: z.string().nullable() })),
        }),
    ),
    childList: z.array(
        z.object({ archiveId: z.uuid(), placementId: z.string().nullable() }),
    ),
});

const query = `
    ${matchRoot("root")}
    OPTIONAL MATCH (target:Archive {id: $targetId})
    WITH root, CASE WHEN $root THEN root ELSE target END AS parent
    CALL (parent) {
        UNWIND $archiveIdList AS id
        MATCH (a:Archive {id: id})
        WHERE NOT a:Delete AND EXISTS {
            MATCH (owner)-[incoming:CONTAINS]->(a)
            WHERE ${isActivePlacement("owner", "incoming")} AND incoming.validToRevision IS NULL
        }
        RETURN collect({
            id: a.id,
            container: a:FileContainer,
            ancestor: CASE WHEN id IN $attachedIdList AND NOT $root THEN EXISTS {
                MATCH p = (a)-[:CONTAINS*0..]->(parent)
                WHERE all(r IN relationships(p) WHERE ${isActiveContains("r")} AND r.validToRevision IS NULL)
            } ELSE false END,
            displayList: [(a)-[d:DISPLAY_AS]->(:File)
                WHERE d.validToRevision IS NULL AND d.deletedAt IS NULL |
                { revision: toString(d.validFromRevision) }]
        }) AS archiveList
    }
    CALL (parent) {
        MATCH (parent)-[r:CONTAINS]->(child:Archive)
        WHERE ${isActiveContains("r")} AND r.validToRevision IS NULL AND NOT child:Delete
            AND ($allChildren OR child.id IN $archiveIdList)
        RETURN collect({ archiveId: child.id, placementId: toLower(r.placementId) }) AS childList
    }
    RETURN {
        revision: toString(coalesce(root._globalRevision, 0)),
        archiveList: archiveList, childList: childList
    } AS snapshot
`;

export async function readPlanGraph(
    target: ImportPlanTarget,
    archiveIdList: string[],
    attachedIdList: string[],
    allChildren: boolean,
) {
    const session = driver.session();
    try {
        const result = await session.executeRead((tx) =>
            tx.run(query, {
                root: target.type === "ROOT",
                targetId: target.type === "ROOT" ? null : target.archiveId,
                archiveIdList,
                attachedIdList,
                allChildren,
            }),
        );

        const snapshot = graphSchema.safeParse(
            result.records[0]?.get("snapshot"),
        );

        return snapshot.success ? snapshot.data : undefined;
    } finally {
        await session.close();
    }
}
