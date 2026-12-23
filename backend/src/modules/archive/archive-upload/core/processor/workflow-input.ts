import { z } from "zod";
import { defineEventContract } from "#app/contracts/workflow.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";
import { createWorkflowInputProcessor } from "#app/workflow/index.js";
import { UploadTargetSchema } from "../../../schema/upload.js";

export const ARCHIVE_UPLOAD_INTENT = "ARCHIVE_UPLOAD_INTENT";

export const archiveUploadIntentWorkflowInputProcessor =
    createWorkflowInputProcessor(ARCHIVE_UPLOAD_INTENT);

export const ArchiveUploadIntentEvent = defineEventContract(
    ARCHIVE_UPLOAD_INTENT,
    [
        {
            code: "SUCCEEDED",
            dataSchema: z.object({
                parent: ArchiveParentSchema,
                target: UploadTargetSchema.optional(),
                planId: z.uuid().optional(),
                fileIdList: z.uuid().array(),
            }),
        },
    ],
);
