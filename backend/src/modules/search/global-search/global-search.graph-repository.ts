import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";

// Same live placement rule as archive-by-id. A deleted placement does not
// invalidate another parent. Limit unique archives before collecting reasons.
const visibleArchive = `EXISTS {
    MATCH (parent)-[r:CONTAINS]->(a)
    WHERE (parent:Archive OR (parent:Root AND parent.singletonKey = "ROOT"))
        AND r.deletedAt IS NULL
}`;

const relatedLimit = 100;

const query = `
    CALL () {
        UNWIND range(0, size($conceptIdList)-1) AS rank
        
        MATCH (c:Concept {id: $conceptIdList[rank]})
        WHERE NOT c:Delete

        CALL (c) {
            CALL (c) {
                MATCH (a:Archive)-[:HAS_CONCEPT]->(c)
                RETURN a

                UNION ALL

                MATCH (a:Archive)-[:WITH]->(s:Statement)-[:WITH|ABOUT_KEY]->(c)
                WHERE NOT s:Delete
                RETURN a
            }
            WITH a WHERE ${visibleArchive}

            RETURN DISTINCT a.id AS id ORDER BY id LIMIT ${relatedLimit + 1}
        }
        RETURN id, min(rank) AS bestRank ORDER BY bestRank, id LIMIT ${relatedLimit + 1}
    }

    WITH collect(id) AS relatedIdList
    UNWIND $archiveIdList + relatedIdList[..${relatedLimit}] AS archiveId

    WITH DISTINCT archiveId, size(relatedIdList) > ${relatedLimit} AS truncated

    MATCH (a:Archive {id:archiveId}) WHERE ${visibleArchive}
    
    RETURN a.id AS id, truncated,
        head([(a)-[:DISPLAY_AS]->(f:File) | f.id]) AS currentFileId,
        [id IN $conceptIdList WHERE EXISTS {
            MATCH (a)-[:HAS_CONCEPT]->(c:Concept {id:id}) WHERE NOT c:Delete
        } OR EXISTS {
            MATCH (a)-[:WITH]->(s:Statement)-[:WITH|ABOUT_KEY]->(c:Concept {id:id})
            WHERE NOT s:Delete AND NOT c:Delete
        }] AS conceptIdList
`;

const RowSchema = z.object({
    id: z.uuid(),
    truncated: z.boolean(),
    currentFileId: z.uuid().nullable(),
    conceptIdList: z.uuid().array(),
});

export async function findSearchArchiveList(
    archiveIdList: string[],
    conceptIdList: string[],
) {
    if (!archiveIdList.length && !conceptIdList.length) return [];

    const { records } = await driver.executeQuery(
        query,
        { archiveIdList, conceptIdList },
        { database: "neo4j" },
    );

    return records.map((record) => RowSchema.parse(record.toObject()));
}
