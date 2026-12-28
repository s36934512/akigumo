import { pathToFileURL } from "node:url";
import { z } from "zod";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { closeDatabase } from "#app/infrastructure/database/prisma.js";
import { isWorkCollectionOrSeries } from "#app/modules/graph/cypher/archive.js";
import { getArchiveCoverCandidates } from "#app/modules/archive/archive-cover/archive-cover.service.js";

// Run offline after draining Graph Sync. Existing groups only need the initialisation marker.
export async function backfillArchiveCover(apply = false) {
    let cursor = "";
    let initialized = 0;
    let preserved = 0;
    while (true) {
        const page = await driver.executeQuery(
            `
            MATCH (owner:Archive)
            WHERE ${isWorkCollectionOrSeries("owner")}
              AND owner.id > $cursor AND owner._coverInitialized IS NULL
            RETURN owner.id AS id, EXISTS { (owner)-[:COVER]->() } AS configured
            ORDER BY id LIMIT 200
        `,
            { cursor },
        );
        if (!page.records.length) return { initialized, preserved };
        for (const row of page.records) {
            cursor = z.uuid().parse(row.get("id"));
            const configured = row.get("configured");
            const candidate = configured
                ? null
                : (await getArchiveCoverCandidates(cursor))[0];
            if (configured) preserved++;
            else if (candidate) initialized++;
            else continue;
            if (!apply) continue;
            await driver.executeQuery(
                `
                MATCH (owner:Archive {id:$cursor})
                WHERE owner._coverInitialized IS NULL
                OPTIONAL MATCH (image:FileContainer {id:$containerId})
                WITH owner, image, EXISTS { (owner)-[:COVER]->() } AS configured
                WHERE configured OR image IS NOT NULL
                SET owner._coverInitialized = true
                FOREACH (_ IN CASE WHEN configured THEN [] ELSE [1] END |
                    CREATE (owner)-[:COVER {position:0}]->(image))
            `,
                { cursor, containerId: candidate?.containerId ?? null },
            );
        }
    }
}

if (
    process.argv[1] &&
    import.meta.url === pathToFileURL(process.argv[1]).href
) {
    const apply = process.argv.includes("--apply");
    try {
        console.log({ apply, ...(await backfillArchiveCover(apply)) });
    } finally {
        await Promise.all([driver.close(), closeDatabase()]);
    }
}
