import { z } from "zod";
import { hasArchivePlacement } from "#app/modules/graph/cypher/archive.js";
import { hasArchiveConcept } from "#app/modules/graph/cypher/concept.js";

import { driver } from "#app/infrastructure/database/neo4j.js";

const visibleArchive = hasArchivePlacement("a", "parent", "r");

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
        [id IN $conceptIdList WHERE ${hasArchiveConcept("a", "s", "c", { id: "id" })}] AS conceptIdList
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
