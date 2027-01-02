import { createRoute, z } from "@hono/zod-openapi";
import { createRouter } from "#app/infrastructure/http/router.js";
import { prisma } from "#app/infrastructure/database/prisma.js";
import {
    EntityStateInputSchema,
    createEntityState,
} from "#app/shared/entity-state.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";
import { publishWorkflowInTransaction } from "#app/workflow/index.js";
import { createSyncIntentOutbox } from "../../graph/graph-sync/graph-sync.processor.js";
import { createGraphMutationMachine } from "../../graph/graph-sync/mutation.machine.js";

const workflowType = "ARCHIVE_EDIT_FLOW_V1";
const route = createRoute({
    method: "post",
    path: "/archive/edit",
    tags: ["Archive"],
    request: {
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: EntityStateInputSchema.extend({
                        id: z.uuid(),
                        expectedStateId: z.uuid(),
                    }),
                },
            },
        },
    },
    responses: {
        202: {
            description: "更新 Archive",
            content: { "application/json": { schema: WorkflowResponseSchema } },
        },
    },
});
const router = createRouter().openapi(route, async (c) => {
    const { id, expectedStateId, ...data } = c.req.valid("json");
    const workflowId = await prisma.$transaction(async (tx) => {
        const state = await createEntityState(tx, data);
        return publishWorkflowInTransaction(tx, {
            workflowType,
            ...createSyncIntentOutbox("archive-edit", [
                { id, expectedStateId, ...state },
            ]),
        });
    });
    return c.json({ workflowId }, 202);
});
export const capability = {
    workflows: [
        { workflowType, machine: createGraphMutationMachine("archiveEdit") },
    ],
    routes: [router],
};
