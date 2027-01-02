import { z } from "zod";
import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";
import { buildGraphOperation } from "#app/modules/graph/graph-sync/graph-sync.operation.js";
import { defineGraphSyncTask } from "#app/modules/graph/graph-sync/graph-sync.task.js";
import { ConceptCreatePayloadSchema } from "#app/modules/ontology/concept-create/concept-create.schema.js";
import { ConceptPairAssociationSchema } from "#app/modules/ontology/schema/index.js";
import { assertVisibleEndpoints } from "../archive-concept/archive-concept.service.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import { enqueueBatch } from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js";

const GraphPayloadSchema = z.strictObject({
    taskList: ConceptPairAssociationSchema.pick({
        targetId: true,
        conceptPairList: true,
    })
        .extend({
            conceptPairList:
                ConceptPairAssociationSchema.shape.conceptPairList.min(1),
        })
        .array()
        .min(1),
});

export const ARCHIVE_CONCEPT_PAIR = "ARCHIVE_CONCEPT_PAIR";

export const WorkflowPayloadSchema = z.object({
    itemList: ConceptCreatePayloadSchema.shape.itemList.element.array(),
    graph: GraphPayloadSchema,
});

export const archiveConceptPairWorkflowInputProcessor = defineProcessor(
    ARCHIVE_CONCEPT_PAIR,
    WorkflowPayloadSchema,
    async (input) => input.payload,
);

export const ArchiveConceptPairEvent = defineEventContract(
    ARCHIVE_CONCEPT_PAIR,
    [{ code: "SUCCEEDED", dataSchema: WorkflowPayloadSchema }],
);

export const conceptPairTask = defineGraphSyncTask(
    "concept-pair",
    GraphPayloadSchema,
    async (payload) => {
        const archiveIdList = payload.taskList.map((item) => item.targetId);

        const conceptIdList = payload.taskList.flatMap((item) =>
            item.conceptPairList.flatMap((pair) => [
                pair.keyConceptId,
                ...pair.valueConceptIdList,
            ]),
        );

        await assertVisibleEndpoints(archiveIdList, conceptIdList);

        return buildGraphOperation("CONCEPT_PAIR", {
            conceptPool: [],
            taskList: payload.taskList,
        });
    },
);

export const searchProcessor = defineProcessor(
    "ARCHIVE_CONCEPT_PAIR_SEARCH",
    z.object({ archiveIdList: z.uuid().array() }),
    async (input) => {
        await enqueueBatch(
            prisma,
            input.payload.archiveIdList.map((entityId) => ({
                entityId,
                entityType: "ARCHIVE",
                operation: "UPSERT",
            })),
        );
        return input.payload;
    },
);
export const SearchEvent = defineEventContract("ARCHIVE_CONCEPT_PAIR_SEARCH", [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({ archiveIdList: z.uuid().array() }),
    },
]);
