import { HTTPException } from "hono/http-exception";

import { driver } from "#app/infrastructure/database/neo4j.js";

import {
    getChildArchiveListCypher,
    getRootArchiveListCypher,
} from "./archive-order.cypher.js";
import {
    type ArchiveOrderListQuery,
    ResponseSchema,
} from "./archive-order.schema.js";

export async function getArchiveOrderList(input: ArchiveOrderListQuery) {
    const { parent } = input;

    const cypher =
        parent.type === "ROOT"
            ? getRootArchiveListCypher
            : getChildArchiveListCypher;

    const {
        records: [record],
    } = await driver.executeQuery(
        cypher,
        parent.type === "ARCHIVE" ? { parentId: parent.archiveId } : {},
        { database: "neo4j", routing: "READ" },
    );

    if (!record) {
        throw new HTTPException(404, {
            message: "PARENT_NOT_FOUND",
        });
    }

    return ResponseSchema.parse(record.toObject());
}
