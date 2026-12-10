import { z } from "zod";

import { defineEventContract } from "#app/contracts/workflow.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import { createWorkflowInputProcessor } from "#app/workflow/index.js";

export const ARCHIVE_ATTACH = "ARCHIVE_ATTACH";

export const archiveAttachWorkflowInputProcessor =
    createWorkflowInputProcessor(ARCHIVE_ATTACH);

export const ArchiveAttachEvent = defineEventContract(ARCHIVE_ATTACH, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            parent: ArchiveParentSchema,
            childArchiveIdList: z.uuid().array(),
        }),
    },
]);
