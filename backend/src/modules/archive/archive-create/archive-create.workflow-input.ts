import { v5 } from "uuid";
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
    async ({ payload, context }) => {
        const archive = await createArchive({
            // Retries of the same workflow must reuse the archive and its search intent.
            id: v5("archive", context.workflowId),
            type: payload.type,
            name: payload.name,
            parentList: payload.parentList,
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
