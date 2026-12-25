import { defineEventContract } from "#app/contracts/workflow.js";
import { defineProcessor } from "#app/kernel/index.js";

import { ArchiveReorderSchema } from "./archive-reorder.schema.js";

export const ARCHIVE_REORDER = "ARCHIVE_REORDER";

export const archiveReorderProcessor = defineProcessor(
    ARCHIVE_REORDER,
    ArchiveReorderSchema,
    async (input) => input.payload,
);

export const ArchiveReorderEvent = defineEventContract(ARCHIVE_REORDER, [
    {
        code: "SUCCEEDED",
        dataSchema: ArchiveReorderSchema,
    },
]);
