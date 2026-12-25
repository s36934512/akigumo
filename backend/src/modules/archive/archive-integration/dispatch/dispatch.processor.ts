import { z } from "zod";
import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";
import { UploadTargetSchema } from "../../schema/upload.js";

import { dispatchFile } from "./dispatch.service.js";

export const ARCHIVE_DISPATCH = "ARCHIVE_DISPATCH";

export const DispatchInputSchema = z.object({
    fileIdList: z.uuid().array(),
    prepared: z.boolean().default(false),
    target: UploadTargetSchema.optional(),
    remainingUncompressDepth: z.int().min(0).max(3).default(3),
    notifyParentOnCompletion: z.boolean().default(false),
});

export const archiveDispatchProcessor = defineProcessor(
    ARCHIVE_DISPATCH,
    DispatchInputSchema,
    async (input) => {
        const {
            fileIdList,
            remainingUncompressDepth,
            notifyParentOnCompletion,
        } = input.payload;

        return dispatchFile({
            target: input.payload.target,
            prepared: input.payload.prepared,
            fileIdList,
            remainingUncompressDepth,
            ...(notifyParentOnCompletion
                ? { parentWorkflowId: input.context.workflowId }
                : {}),
        });
    },
);

export const ArchiveDispatchEvent = defineEventContract(ARCHIVE_DISPATCH, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            fileIdList: z.uuid().array(),
        }),
    },
]);
