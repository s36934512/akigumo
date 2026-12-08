import { driver } from "#app/infrastructure/database/neo4j.js";

import type { ArchiveOrderListQuery } from "../api/schema.js";

export async function getArchiveOrderList(input: ArchiveOrderListQuery) {
    const { parent } = input;

    const cypher =
        parent.type === "ROOT"
            ? `
                MATCH (:Root {singletonKey: "ROOT"})
                    -[r:CONTAINS]->(child:Archive)
                WHERE NOT child:Delete
                RETURN child.id AS archiveId, r.position AS position
                ORDER BY position ASC, archiveId ASC
            `
            : `
                MATCH (:Archive {id: $parentId})
                    -[r:CONTAINS]->(child:Archive)
                WHERE NOT child:Delete
                RETURN child.id AS archiveId, r.position AS position
                ORDER BY position ASC, archiveId ASC
            `;

    const { records } = await driver.executeQuery(
        cypher,
        parent.type === "ARCHIVE" ? { parentId: parent.archiveId } : {},
        { database: "neo4j" },
    );

    return {
        orderedChildIdList: records.map(
            (record) => record.get("archiveId") as string,
        ),
    };
}
