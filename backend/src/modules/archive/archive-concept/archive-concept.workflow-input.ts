import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";
import { ConceptAssociationSyncSchema } from "#app/modules/ontology/schema/index.js";
import { prepareArchiveConcept } from "./associate/associate.preparation.js";
import { ArchiveConceptSchema } from "./associate/associate.schema.js";
import { createConceptBatch } from "./associate/associate.service.js";
import { BatchRequestSchema } from "./batch/batch.schema.js";

export const ARCHIVE_CONCEPT = "ARCHIVE_CONCEPT";

export const archiveConceptProcessor = defineProcessor(
    ARCHIVE_CONCEPT,
    ArchiveConceptSchema.array().or(BatchRequestSchema),
    async (input) => {
        if (!Array.isArray(input.payload)) {
            return {
                conceptPool: [],
                associationList: input.payload.changeList.map((item) => ({
                    targetId: item.archiveId,
                    conceptIdList: item.addConceptIdList,
                    removeConceptIdList: item.removeConceptIdList,
                })),
            };
        }
        const prepared = prepareArchiveConcept(input.payload);

        const syncPayload = ConceptAssociationSyncSchema.parse(prepared);
        await createConceptBatch(prepared.conceptPool);

        return syncPayload;
    },
);

export const ArchiveConceptEvent = defineEventContract(ARCHIVE_CONCEPT, [
    {
        code: "SUCCEEDED",
        dataSchema: ConceptAssociationSyncSchema,
    },
]);
