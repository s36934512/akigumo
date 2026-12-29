import { v7 as uuidv7 } from "uuid";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { createEntityState } from "#app/shared/entity-state.js";
import { publishWorkflowInTransaction } from "#app/workflow/index.js";

import type { CreateConceptInput } from "./concept-create.schema.js";
import { CONCEPT_CREATE } from "./concept-create.workflow-input.js";
import { WORKFLOW_TYPE } from "./workflow/concept-create.machine.js";

export async function createConcept(input: CreateConceptInput) {
    return prisma.$transaction(async (tx) => {
        const itemList = [];
        for (const concept of input) {
            const state = await createEntityState(tx, concept);
            itemList.push({ conceptId: uuidv7(), ...state });
        }

        const payload = { itemList };

        return publishWorkflowInTransaction(tx, {
            workflowType: WORKFLOW_TYPE,
            operation: CONCEPT_CREATE,
            payload,
        });
    });
}
