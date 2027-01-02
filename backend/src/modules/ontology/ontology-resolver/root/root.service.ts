import neo4j from "neo4j-driver";
import { driver } from "#app/infrastructure/database/neo4j.js";
import type { PaginationQuery } from "#app/shared/schema/index.js";

import type { OntologyResolver } from "../ontology-resolver.schema.js";
import {
    countIsolatedConceptCypher,
    countKeyOnlyConceptCypher,
    getIsolatedConceptListCypher,
    getKeyOnlyConceptListCypher,
} from "./root.cypher.js";

type RootInput = Extract<OntologyResolver, { operation: "ROOT" }>;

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
    query: string,
    countQuery: string,
) {
    const [recordResult, countResult] = await Promise.all([
        driver.executeQuery(
            query,
            {
                ...getPaginationParams(pagination),
            },
            { database: "neo4j" },
        ),
        driver.executeQuery(countQuery, {}, { database: "neo4j" }),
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
    const { isolated, keyOnly } = input;

    const [isolatedStructure, keyOnlyStructure] = await Promise.all([
        getRootCategoryStructure(
            isolated,
            getIsolatedConceptListCypher,
            countIsolatedConceptCypher,
        ),
        getRootCategoryStructure(
            keyOnly,
            getKeyOnlyConceptListCypher,
            countKeyOnlyConceptCypher,
        ),
    ]);

    return {
        isolated: isolatedStructure,
        keyOnly: keyOnlyStructure,
    };
}
