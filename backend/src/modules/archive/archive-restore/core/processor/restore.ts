import { z } from "zod";

import { defineEventContract } from "#app/contracts/workflow.js";
import { defineProcessor } from "#app/kernel/index.js";

import { ArchiveRestoreSchema } from "../../api/schema.js";
import { restoreArchiveDeletion } from "../service.js";

export const ARCHIVE_RESTORE = "ARCHIVE_RESTORE";

export const archiveRestoreProcessor = defineProcessor(
    ARCHIVE_RESTORE,
    ArchiveRestoreSchema,
    async (input) => {
        const archiveIdList = await restoreArchiveDeletion(
            input.payload.deletionIdList,
        );

        return { archiveIdList };
    },
);

export const ArchiveRestoreEvent = defineEventContract(ARCHIVE_RESTORE, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            archiveIdList: z.uuid().array(),
        }),
    },
]);
