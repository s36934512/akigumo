import { z } from "zod";

import { defineEventContract } from "#app/contracts/workflow.js";
import { defineProcessor } from "#app/kernel/index.js";

import { ArchiveRestoreListSchema } from "../../api/schema.js";
import { ArchiveRestoreCommandSchema } from "../schema.js";
import { restoreArchiveDeletion } from "../service.js";

export const ARCHIVE_RESTORE = "ARCHIVE_RESTORE";

export const archiveRestoreProcessor = defineProcessor(
    ARCHIVE_RESTORE,
    ArchiveRestoreListSchema,
    async (input) => {
        const restoreCommandList = await restoreArchiveDeletion(input.payload);

        return { restoreCommandList };
    },
);

export const ArchiveRestoreEvent = defineEventContract(ARCHIVE_RESTORE, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            restoreCommandList: ArchiveRestoreCommandSchema.array(),
        }),
    },
]);
