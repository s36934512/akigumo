import { HTTPException } from "hono/http-exception";

import type { Prisma } from "#app/generated/prisma/client.js";
import { driver } from "#app/infrastructure/database/neo4j.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import type { ConceptRegistryWithId } from "#app/modules/ontology/schema/index.js";
import { createEntityState } from "#app/shared/entity-state.js";
import { uniqueArray } from "#app/utils/array.js";
import { publishWorkflowInTransaction } from "#app/workflow/index.js";

import { visibleEndpointsCypher } from "./archive-concept.cypher.js";

export async function assertVisibleEndpoints(
    archiveIdList: string[],
    conceptIdList: string[],
) {
    const { records } = await driver.executeQuery(
        visibleEndpointsCypher,
        {
            archiveIdList: uniqueArray(archiveIdList),
            conceptIdList: uniqueArray(conceptIdList),
        },
        { database: "neo4j" },
    );

    if (records[0]?.get("available") !== true) {
        throw new HTTPException(404, {
            message: "ARCHIVE_OR_CONCEPT_UNAVAILABLE",
        });
    }
}

export async function publishConceptWorkflow(
    workflowType: string,
    operation: string,
    conceptList: ConceptRegistryWithId[],
    archiveIdList: string[],
    conceptIdList: string[],
    graph: Prisma.InputJsonValue,
) {
    const createdSet = new Set(conceptList.map((c) => c.id));
    await assertVisibleEndpoints(
        archiveIdList,
        conceptIdList.filter((id) => !createdSet.has(id)),
    );

    return prisma.$transaction(async (tx) => {
        const itemList = [];

        for (const { id, ...concept } of conceptList) {
            itemList.push({
                conceptId: id,
                ...(await createEntityState(tx, concept)),
            });
        }

        return publishWorkflowInTransaction(tx, {
            workflowType,
            operation,
            payload: {
                graph,
                itemList,
            },
        });
    });
}
