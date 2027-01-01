import { driver } from "#app/infrastructure/database/neo4j.js";

import { getArchiveParentsCypher } from "./archive-parents.cypher.js";
import { ParentSchema } from "./archive-parents.schema.js";

export async function getArchiveParentList(archiveId: string) {
    const { records } = await driver.executeQuery(
        getArchiveParentsCypher,
        { archiveId },
        { database: "neo4j" },
    );

    return records.map((record) => ParentSchema.parse(record.get("parent")));
}
