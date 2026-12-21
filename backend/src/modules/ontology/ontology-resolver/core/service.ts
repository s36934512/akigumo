import { createHash } from "node:crypto";
import { HTTPException } from "hono/http-exception";
import neo4j from "neo4j-driver";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { resolveEquivalentConceptIdList } from "#app/modules/ontology/ontology-equivalence/core/service.js";
import type { PaginationQuery } from "#app/shared/schema/index.js";
import { uniqueArray } from "#app/utils/array.js";

import type { OntologyResolver } from "../api/schema.js";
import {
    getNeighborsCypher,
    getStatementParticipantCypher,
} from "./cypher/neighbors.js";
import {
    countIsolatedConceptCypher,
    countKeyOnlyConceptCypher,
    getIsolatedConceptListCypher,
    getKeyOnlyConceptListCypher,
} from "./cypher/root.js";
import type { StatementRecord } from "./mapper/type.js";

type NeighborsInput = Extract<OntologyResolver, { operation: "NEIGHBORS" }>;

type RootInput = Extract<OntologyResolver, { operation: "ROOT" }>;

function parseStatementCursor(cursor?: string) {
    if (!cursor) {
        return {
            cursorOutboxId: null,
            cursorFirstIndex: null,
            cursorSecondIndex: null,
        };
    }

    const partList = cursor.split("-");

    if (
        partList.length < 1 ||
        partList.length > 3 ||
        partList.some((part) => !/^\d+$/.test(part))
    ) {
        throw new Error("Invalid statement cursor");
    }

    const numberList = partList.map(Number);

    if (!numberList.every(Number.isSafeInteger)) {
        throw new Error("Statement cursor exceeds safe integer range");
    }

    return {
        cursorOutboxId: numberList[0],
        cursorFirstIndex: numberList[1] ?? -1,
        cursorSecondIndex: numberList[2] ?? -1,
    };
}

function getPaginationParams(pagination: PaginationQuery) {
    return {
        skip: neo4j.int((pagination.page - 1) * pagination.pageSize),
        pageSize: neo4j.int(pagination.pageSize),
    };
}

function getPaginationResult(pagination: PaginationQuery, total: number) {
    return {
        page: pagination.page,
        pageSize: pagination.pageSize,
        total,
        totalPage: Math.ceil(total / pagination.pageSize),
        hasNextPage: pagination.page * pagination.pageSize < total,
    };
}

async function getRootCategoryStructure(
    pagination: PaginationQuery,
    showDeleted: boolean,
    query: string,
    countQuery: string,
) {
    const [recordResult, countResult] = await Promise.all([
        driver.executeQuery(
            query,
            {
                ...getPaginationParams(pagination),
                showDeleted,
            },
            { database: "neo4j" },
        ),
        driver.executeQuery(countQuery, { showDeleted }, { database: "neo4j" }),
    ]);

    const conceptIdList = recordResult.records.map(
        (record) => record.get("id") as string,
    );

    const total = countResult.records[0].get("total").toNumber();

    return {
        nodeList: conceptIdList.map((id) => ({ id })),
        pagination: getPaginationResult(pagination, total),
    };
}

export async function getRootStructure(input: RootInput) {
    const { isolated, keyOnly, showDeleted } = input;

    const [isolatedStructure, keyOnlyStructure] = await Promise.all([
        getRootCategoryStructure(
            isolated,
            showDeleted,
            getIsolatedConceptListCypher,
            countIsolatedConceptCypher,
        ),
        getRootCategoryStructure(
            keyOnly,
            showDeleted,
            getKeyOnlyConceptListCypher,
            countKeyOnlyConceptCypher,
        ),
    ]);

    return {
        isolated: isolatedStructure,
        keyOnly: keyOnlyStructure,
    };
}

export async function getNeighborsStructure(input: NeighborsInput) {
    const { conceptId, limit, cursor, showDeleted } = input;

    const conceptIdList = input.includeEquivalent
        ? await resolveEquivalentConceptIdList([conceptId])
        : [conceptId];
    const prefix = input.includeEquivalent
        ? `${createHash("sha256")
              .update(JSON.stringify([conceptId, showDeleted, conceptIdList]))
              .digest("hex")}.`
        : "";
    if (
        cursor &&
        (!cursor.startsWith(prefix) || (!prefix && cursor.includes(".")))
    )
        throw new HTTPException(409, { message: "CURSOR_STALE" });
    const cursorParams = parseStatementCursor(cursor?.slice(prefix.length));

    const { records: statementRecordList } = await driver.executeQuery(
        getNeighborsCypher,
        {
            conceptIdList,
            showDeleted,
            limitPlusOne: neo4j.int(limit + 1),
            ...cursorParams,
        },
        {
            database: "neo4j",
        },
    );

    const statementIdList = statementRecordList.map(
        (record) => record.get("id") as string,
    );

    const hasNextPage = statementIdList.length > limit;
    const currentStatementIdList = statementIdList.slice(0, limit);

    const nextCursor = hasNextPage
        ? prefix + currentStatementIdList.at(-1)
        : null;

    let statementList: StatementRecord[] = [];

    if (currentStatementIdList.length > 0) {
        const { records: participantRecordList } = await driver.executeQuery(
            getStatementParticipantCypher,
            {
                statementIdList: currentStatementIdList,
                showDeleted,
            },
            { database: "neo4j" },
        );

        statementList = participantRecordList.map((record) => ({
            statementId: record.get("statementId") as string,
            statementType: record.get("type") as string,
            participantList: record.get(
                "participantList",
            ) as StatementRecord["participantList"],
        }));
    }

    const nodeIdList = uniqueArray([
        conceptId,
        ...statementList.flatMap((statement) =>
            statement.participantList.map(
                (participant) => participant.conceptId,
            ),
        ),
    ]);

    return {
        nodeIdList,
        statementList,
        pagination: {
            hasNextPage,
            nextCursor,
        },
    };
}

export async function findConcept(conceptIdList: string[]) {
    return prisma.concept.findMany({
        where: {
            id: { in: conceptIdList },
        },
    });
}
