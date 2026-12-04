import { z } from "zod";

import { defineEventContract } from "#app/contracts/workflow.js";
import { defineProcessor } from "#app/kernel/index.js";

import { ArchiveReorderSchema } from "../../api/schema.js";

export const ARCHIVE_REORDER = "ARCHIVE_REORDER";

export const archiveReorderProcessor = defineProcessor(
    ARCHIVE_REORDER,
    ArchiveReorderSchema.single,
    async (input) => {
        return {
            parent: input.payload.parent,
            orderedArchiveIdList: input.payload.orderedArchiveIdList,
        };
    },
);

export const ArchiveReorderEvent = defineEventContract(ARCHIVE_REORDER, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            parent: ArchiveReorderSchema.single.shape.parent,
            orderedArchiveIdList: z.uuid().array(),
        }),
    },
]);
