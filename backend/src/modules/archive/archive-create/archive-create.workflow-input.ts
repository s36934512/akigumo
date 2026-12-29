import { defineEventContract } from "#app/contracts/workflow.js";
import { createWorkflowInputProcessor } from "#app/workflow/index.js";

import { ArchiveCreatePayloadSchema } from "./archive-create.schema.js";

export const ARCHIVE_CREATE = "ARCHIVE_CREATE";

export const archiveCreateWorkflowInputProcessor =
    createWorkflowInputProcessor(ARCHIVE_CREATE);

export const ArchiveCreateEvent = defineEventContract(ARCHIVE_CREATE, [
    {
        code: "SUCCEEDED",
        dataSchema: ArchiveCreatePayloadSchema,
    },
]);
