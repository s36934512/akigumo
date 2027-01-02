import { HTTPException } from "hono/http-exception";
import neo4j from "neo4j-driver";
import { z } from "zod";

import { driver } from "#app/infrastructure/database/neo4j.js";
import { findEntityStateMap } from "#app/shared/entity-state.repository.js";
import {
    Neo4jDateSchema,
    Neo4jNonnegativeIntegerSchema,
} from "#app/shared/schema/neo4j.js";

import { type ConceptQuery, ConceptSchema } from "../ontology-query.schema.js";
import { getConceptListCypher } from "./list-concept.cypher.js";

const ConceptReferenceSchema = z.object({
    id: z.uuid(),
    stateId: z.uuid(),
    createdAt: Neo4jDateSchema,
});

const ConceptListRecordSchema = z.object({
    total: Neo4jNonnegativeIntegerSchema,
    page: ConceptReferenceSchema.array(),
});

export async function findConceptList(query: ConceptQuery) {
    const { records } = await driver.executeQuery(
        getConceptListCypher(query.sort),
        {
            conceptIdList: query.conceptIdList ?? null,
            search: query.search,
            includeEquivalent: query.includeEquivalent ?? false,

            offset: neo4j.int((query.page - 1) * query.pageSize),
            pageSize: neo4j.int(query.pageSize),
        },
        {
            database: "neo4j",
            routing: neo4j.routing.READ,
        },
    );

    const [record] = records;

    if (records.length !== 1 || !record) {
        throw new Error("Invalid concept list query result.");
    }

    const parsed = ConceptListRecordSchema.safeParse(record.toObject());

    if (!parsed.success) {
        throw new HTTPException(503, {
            message: "CONCEPT_PROJECTION_STALE",
        });
    }

    const { total, page } = parsed.data;

    if (page.length === 0) {
        return {
            conceptList: [],
            total,
        };
    }

    const stateMap = await findEntityStateMap(page.map((item) => item.stateId));

    const conceptList = page.map((item) => {
        const state = stateMap.get(item.stateId);

        if (!state) {
            throw new HTTPException(503, {
                message: "CONCEPT_PROJECTION_STALE",
            });
        }

        return ConceptSchema.parse({
            id: item.id,
            stateId: item.stateId,

            name: state.name,
            description: state.description,
            metadata: state.metadata,

            createdAt: item.createdAt.toISOString(),
            updatedAt: state.createdAt.toISOString(),
        });
    });

    return {
        conceptList,
        total,
    };
}
