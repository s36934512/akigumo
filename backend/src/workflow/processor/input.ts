import { z } from "zod";

import { defineProcessor } from "#app/kernel/index.js";

const WorkflowInputSchema = z.unknown();

export function createWorkflowInputProcessor(action: string) {
    return defineProcessor(
        action,
        WorkflowInputSchema,
        async (input) => input.payload,
    );
}
