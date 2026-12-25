import { z } from "zod";

import { defineEventContract } from "#app/contracts/workflow.js";
import { defineProcessor } from "#app/kernel/index.js";

import { ArchiveRestoreResultSchema } from "./archive-restore.command-schema.js";
import { updateArchiveDeletion } from "./archive-restore.service.js";

export const ARCHIVE_RESTORE_RESULT = "ARCHIVE_RESTORE_RESULT";

export const archiveRestoreResultProcessor = defineProcessor(
    ARCHIVE_RESTORE_RESULT,
    ArchiveRestoreResultSchema.array(),
    async (input) => {
        await updateArchiveDeletion(input.payload);

        return {};
    },
);

export const ArchiveRestoreResultEvent = defineEventContract(
    ARCHIVE_RESTORE_RESULT,
    [
        {
            code: "SUCCEEDED",
            dataSchema: z.object({}),
        },
    ],
);
