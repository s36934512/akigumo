import neo4j from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { normalizeNeo4jInteger } from "#app/utils/neo4j.js";

import { ConceptListSchema } from "./archive-trash.schema.js";
import {
    getArchiveDeletionCountCypher,
    getArchiveGraphInfoCypher,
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

export async function getArchiveGraphInfo(archiveIdList: string[]) {
    if (archiveIdList.length === 0) {
        return [];
    }

    const { records } = await driver.executeQuery(
        getArchiveGraphInfoCypher,
        { archiveIdList },
        { database: "neo4j" },
    );

    return records.map((record) => ({
        archiveId: z.uuid().parse(record.get("archiveId")),
        currentFileId: z.uuid().nullable().parse(record.get("currentFileId")),
        conceptList: ConceptListSchema.parse(record.get("conceptList")),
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
