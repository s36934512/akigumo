import { driver } from "#app/infrastructure/database/neo4j.js";

import type { ArchiveOrderListQuery } from "../api/schema.js";
import {
    getChildArchiveListCypher,
    getRootArchiveListCypher,
} from "./cypher.js";

export async function getArchiveOrderList(input: ArchiveOrderListQuery) {
    const { parent } = input;

    const cypher =
        parent.type === "ROOT"
            ? getRootArchiveListCypher
            : getChildArchiveListCypher;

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
