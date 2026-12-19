import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";
import { ConceptAssociationSyncSchema } from "#app/modules/ontology/schema/index.js";

import { ArchiveConceptSchema } from "../../api/schema.js";
import { prepareArchiveConcept } from "../preparation.js";
import { createConceptBatch } from "../service.js";

export const ARCHIVE_CONCEPT = "ARCHIVE_CONCEPT";

export const archiveConceptProcessor = defineProcessor(
    ARCHIVE_CONCEPT,
    ArchiveConceptSchema.array(),
    async (input) => {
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
