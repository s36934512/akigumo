import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { isArchiveParent } from "#app/modules/graph/cypher/archive.js";

export async function queryStatisticsOverview() {
    const { records } = await driver.executeQuery(
        `
        MATCH (parent)-[r:CONTAINS]->(a:Archive)
        WHERE ${isArchiveParent("parent")}
        WITH a, count(r.deletedAt) AS removed, count(r) AS total
        WHERE removed = total
        RETURN a.id AS id
    `,
        {},
        { database: "neo4j" },
    );

    const deletedIdList = records.map((record) =>
        z.uuid().parse(record.get("id")),
    );

    return {
        archive: {},

        file: {},

        concept: {},
    };
}
