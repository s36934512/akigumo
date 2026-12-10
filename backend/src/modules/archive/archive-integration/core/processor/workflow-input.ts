import { z } from "zod";

import { defineEventContract } from "#app/contracts/workflow.js";
import { createWorkflowInputProcessor } from "#app/workflow/index.js";

export const ARCHIVE_INTEGRATION = "ARCHIVE_INTEGRATION";

export const archiveIntegrationWorkflowInputProcessor =
    createWorkflowInputProcessor(ARCHIVE_INTEGRATION);

export const StrategySchema = z.object({
    shouldUncompress: z.boolean(),
    shouldTranscode: z.boolean(),
});

export const ArchiveIntegrationEvent = defineEventContract(
    ARCHIVE_INTEGRATION,
    [
        {
            code: "SUCCEEDED",
            dataSchema: z.object({
                fileId: z.uuid(),
                strategy: StrategySchema,
                remainingUncompressDepth: z.int().min(0).max(3),
                parentWorkflowId: z.uuid().optional(),
            }),
        },
    ],
);
