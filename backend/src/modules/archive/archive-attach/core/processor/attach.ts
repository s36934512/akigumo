import { z } from "zod";

import { defineEventContract } from "#app/contracts/workflow.js";
import { defineProcessor } from "#app/kernel/index.js";

import { ArchiveAttachSchema } from "../../api/schema.js";

export const ARCHIVE_ATTACH = "ARCHIVE_ATTACH";

export const archiveAttachProcessor = defineProcessor(
    ARCHIVE_ATTACH,
    ArchiveAttachSchema.single,
    async (input) => {
        return {
            parent: input.payload.parent,
            childArchiveIdList: input.payload.childArchiveIdList,
        };
    },
);

export const ArchiveAttachEvent = defineEventContract(ARCHIVE_ATTACH, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            parent: ArchiveAttachSchema.single.shape.parent,
            childArchiveIdList: z.uuid().array(),
        }),
    },
]);
