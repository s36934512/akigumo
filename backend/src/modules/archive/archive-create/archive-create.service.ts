import { v7 as uuidv7 } from "uuid";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { createEntityState } from "#app/shared/entity-state.js";
import { publishWorkflowInTransaction } from "#app/workflow/index.js";

import type { CreateArchiveInput } from "./archive-create.schema.js";
import { ARCHIVE_CREATE } from "./archive-create.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/archive-create.machine.js";

export async function createArchive(input: CreateArchiveInput) {
    return prisma.$transaction(async (tx) => {
        const state = await createEntityState(tx, input);

        const payload = {
            archiveId: uuidv7(),
            parentList: input.parentList,
            ...state,
        };

        return publishWorkflowInTransaction(tx, {
            workflowType: WORKFLOW_TYPE,
            operation: ARCHIVE_CREATE,
            payload,
        });
    });
}
