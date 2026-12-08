import { ArchiveParentSchema } from "@akigumo/contracts";
import { z } from "zod";

import { defineEventContract } from "#app/contracts/workflow.js";
import { defineProcessor } from "#app/kernel/index.js";

import { ArchiveAttachSchema } from "../../api/schema.js";

export const ARCHIVE_ATTACH = "ARCHIVE_ATTACH";

export const archiveAttachProcessor = defineProcessor(
    ARCHIVE_ATTACH,
    ArchiveAttachSchema,
    async (input) => {
        const { parent, childArchiveIdList } = input.payload;

        return { parent, childArchiveIdList };
    },
);

export const ArchiveAttachEvent = defineEventContract(ARCHIVE_ATTACH, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            parent: ArchiveParentSchema,
            childArchiveIdList: z.uuid().array(),
        }),
    },
]);
