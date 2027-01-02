import { z } from "zod";

import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";
import { buildGraphOperation } from "#app/modules/graph/graph-sync/graph-sync.operation.js";
import { defineGraphSyncTask } from "#app/modules/graph/graph-sync/graph-sync.task.js";
import { ConceptCreatePayloadSchema } from "#app/modules/ontology/concept-create/concept-create.schema.js";
import type { ConceptRegistryWithId } from "#app/modules/ontology/schema/index.js";

import {
    type ArchiveConceptChange,
    ArchiveConceptChangePayloadSchema,
} from "./archive-concept.schema.js";
import {
    assertVisibleEndpoints,
    publishConceptWorkflow,
} from "./archive-concept.service.js";

export const ARCHIVE_CONCEPT = "ARCHIVE_CONCEPT";

export const WorkflowPayloadSchema = z.object({
    itemList: ConceptCreatePayloadSchema.shape.itemList.element.array(),
    graph: ArchiveConceptChangePayloadSchema,
});

export async function publishArchiveConcept(
    workflowType: string,
    changeList: ArchiveConceptChange[],
    conceptList: ConceptRegistryWithId[],
) {
    const graph = ArchiveConceptChangePayloadSchema.parse({
        changeList,
    });

    const archiveIdList = graph.changeList.map((item) => item.archiveId);

    const conceptIdList = graph.changeList.flatMap((item) => [
        ...item.addConceptIdList,
        ...item.removeConceptIdList,
    ]);

    return publishConceptWorkflow(
        workflowType,
        ARCHIVE_CONCEPT,
        conceptList,
        archiveIdList,
        conceptIdList,
        graph,
    );
}
export const archiveConceptProcessor = defineProcessor(
    ARCHIVE_CONCEPT,
    WorkflowPayloadSchema,
    async (input) => input.payload,
);

export const ArchiveConceptEvent = defineEventContract(ARCHIVE_CONCEPT, [
    {
        code: "SUCCEEDED",
        dataSchema: WorkflowPayloadSchema,
    },
]);

export const conceptAssociationTask = defineGraphSyncTask(
    "concept-association",
    ArchiveConceptChangePayloadSchema,
    async (payload) => {
        await assertVisibleEndpoints(
            payload.changeList.map((item) => item.archiveId),
            payload.changeList.flatMap((item) => [
                ...item.addConceptIdList,
                ...item.removeConceptIdList,
            ]),
        );

        return buildGraphOperation("CONCEPT_ASSOCIATION", payload);
    },
);
