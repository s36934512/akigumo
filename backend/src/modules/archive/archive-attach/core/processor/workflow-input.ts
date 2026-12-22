import { defineEventContract } from "#app/contracts/workflow.js";
import { createWorkflowInputProcessor } from "#app/workflow/index.js";

import { AttachInputSchema } from "../../api/schema.js";

export const ARCHIVE_ATTACH = "ARCHIVE_ATTACH";

export const archiveAttachWorkflowInputProcessor = createWorkflowInputProcessor(ARCHIVE_ATTACH);

export const ArchiveAttachEvent = defineEventContract(ARCHIVE_ATTACH, [
    {
        code: "SUCCEEDED",
        dataSchema: AttachInputSchema,
    },
]);
