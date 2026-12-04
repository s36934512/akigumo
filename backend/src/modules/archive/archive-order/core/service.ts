import { driver } from "#app/infrastructure/database/neo4j.js";

import type { ArchiveOrderListQuery } from "../api/schema.js";

export async function getArchiveOrderList(query: ArchiveOrderListQuery) {
    const cypher =
        query.scope.type === "ROOT"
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
        query.scope.type === "PARENT" ? { parentId: query.scope.parentId } : {},
        { database: "neo4j" },
    );

    return {
        orderedChildIdList: records.map(
            (record) => record.get("archiveId") as string,
        ),
    };
}
