import { z } from "zod";

import { defineEventContract } from "#app/contracts/index.js";
import { defineProcessor } from "#app/kernel/index.js";
import { uniqueArray } from "#app/utils/array.js";

import { ArchiveDeleteSchema } from "./archive-delete.schema.js";
import { validateArchiveChildren } from "./archive-delete.graph-repository.js";
import { createArchiveDeletion } from "./archive-delete.service.js";

export const ARCHIVE_DELETE = "ARCHIVE_DELETE";

export const archiveDeleteProcessor = defineProcessor(
    ARCHIVE_DELETE,
    ArchiveDeleteSchema,
    async (input) => {
        const archiveIdList = uniqueArray(input.payload.archiveIdList);

        const isValid = await validateArchiveChildren(
            input.payload.parent,
            archiveIdList,
        );

        if (!isValid) {
            throw new Error(
                "Selected archives are not direct children of the parent.",
            );
        }

        const result = await createArchiveDeletion({
            parent: input.payload.parent,
            archiveIdList,
        });

        return {
            deletionId: result.deletionId,
        };
    },
);

export const ArchiveDeleteEvent = defineEventContract(ARCHIVE_DELETE, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            deletionId: z.uuid(),
        }),
    },
]);
