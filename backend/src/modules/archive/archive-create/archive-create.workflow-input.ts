import { z } from "zod";

import { defineEventContract } from "#app/contracts/workflow.js";
import { defineProcessor } from "#app/kernel/index.js";
import { ArchiveParentSchema } from "#app/modules/archive/schema/index.js";

import { RequestSchema } from "./archive-create.schema.js";
import { createArchive } from "./archive-create.service.js";

export const ARCHIVE_CREATE = "ARCHIVE_CREATE";

export const archiveCreateWorkflowInputProcessor = defineProcessor(
    ARCHIVE_CREATE,
    RequestSchema,
    async ({ payload }) => {
        const archive = await createArchive({
            type: payload.type,
            name: payload.name,
        });

        return {
            archiveId: archive.id,
            parentList: payload.parentList,
        };
    },
);

export const ArchiveCreateEvent = defineEventContract(ARCHIVE_CREATE, [
    {
        code: "SUCCEEDED",
        dataSchema: z.object({
            archiveId: z.uuid(),
            parentList: ArchiveParentSchema.array(),
        }),
    },
]);
