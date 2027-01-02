import neo4j from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { normalizeNeo4jInteger } from "#app/utils/neo4j.js";

import {
    getArchiveDeletionCountCypher,
    getTrashChildrenCypher,
} from "./archive-trash.cypher.js";

export async function getArchiveDeletionCount(deletionIdList: string[]) {
    if (deletionIdList.length === 0) {
        return [];
    }

    const { records } = await driver.executeQuery(
        getArchiveDeletionCountCypher,
        {
            deletionIdList,
        },
        {
            database: "neo4j",
        },
    );

    return records.map((record) => ({
        deletionId: z.uuid().parse(record.get("deletionId")),
        affectedArchiveCount: z
            .int()
            .nonnegative()
            .parse(normalizeNeo4jInteger(record.get("affectedArchiveCount"))),
    }));
}

export async function getTrashChildrenFromGraph(
    deletionId: string,
    parentId: string,
    selectedArchiveIdList: string[],
    page: number,
    pageSize: number,
) {
    const { records } = await driver.executeQuery(
        getTrashChildrenCypher,
        {
            deletionId,
            parentId,
            selectedArchiveIdList,
            skip: neo4j.int((page - 1) * pageSize),
            pageSize: neo4j.int(pageSize),
        },
        {
            database: "neo4j",
        },
    );

    if (records.length === 0) {
        throw new Error("Invalid trash parent");
    }

    const record = records[0];

    return {
        archiveIdList: z.uuid().array().parse(record.get("archiveIdList")),
        total: z
            .int()
            .nonnegative()
            .parse(normalizeNeo4jInteger(record.get("total"))),
    };
}

export async function getActiveDeletionIdList() {
    const { records } = await driver.executeQuery(
        `
 MATCH ()-[r:CONTAINS]->(:Archive)
 WHERE r.deletedAt IS NOT NULL AND r.validToRevision IS NULL AND r.deletionId IS NOT NULL
 RETURN DISTINCT r.deletionId AS id
 `,
        {},
        { database: "neo4j" },
    );
    return records.map((row) => z.uuid().parse(row.get("id")));
}
