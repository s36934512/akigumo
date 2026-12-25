import { defineEventContract } from "#app/contracts/index.js";
import { createWorkflowInputProcessor } from "#app/workflow/index.js";

import { ArchiveConceptRemoveSchema } from "./remove/remove.schema.js";

export const ARCHIVE_CONCEPT_REMOVE = "ARCHIVE_CONCEPT_REMOVE";

export const archiveConceptRemoveWorkflowInputProcessor =
    createWorkflowInputProcessor(ARCHIVE_CONCEPT_REMOVE);

export const ArchiveConceptRemoveEvent = defineEventContract(
    ARCHIVE_CONCEPT_REMOVE,
    [
        {
            code: "SUCCEEDED",
            dataSchema: ArchiveConceptRemoveSchema.array(),
        },
    ],
);
