import { HTTPException } from "hono/http-exception";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { isVisibleArchive } from "#app/modules/graph/cypher/archive.js";
import { isVisibleConcept } from "#app/modules/graph/cypher/concept.js";
import { uniqueArray } from "#app/utils/array.js";

export async function assertVisibleEndpoints(
    archiveIdList: string[],
    conceptIdList: string[],
) {
    const { records } = await driver.executeQuery(
        `
        RETURN all(id IN $archiveIdList WHERE EXISTS {
            MATCH (a:Archive {id: id})-[h:HAS_STATE]->(:EntityState)
            WHERE ${isVisibleArchive("a", "p", "r")}
                AND h.validToRevision IS NULL
        }) AND all(id IN $conceptIdList WHERE EXISTS {
            MATCH (c:Concept {id: id})
            WHERE ${isVisibleConcept("c", "s")}
        }) AS available
        `,
        {
            archiveIdList: uniqueArray(archiveIdList),
            conceptIdList: uniqueArray(conceptIdList),
        },
        { database: "neo4j" },
    );

    if (records[0]?.get("available") !== true) {
        throw new HTTPException(404, {
            message: "ARCHIVE_OR_CONCEPT_UNAVAILABLE",
        });
    }
}
