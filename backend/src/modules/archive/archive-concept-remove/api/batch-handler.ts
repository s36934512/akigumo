import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { publishWorkflow } from "#app/workflow/index.js";

import { ARCHIVE_CONCEPT_REMOVE } from "../core/processor/workflow-input.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { batchRoute } from "./batch-route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleBatchArchiveConceptRemove = app.openapi(
    batchRoute,
    async (c) => {
        const payload = c.req.valid("json");

        const workflowId = await publishWorkflow({
            workflowType: WORKFLOW_TYPE,
            operation: ARCHIVE_CONCEPT_REMOVE,
            payload,
        });

        return c.json({ workflowId }, 202);
    },
);
