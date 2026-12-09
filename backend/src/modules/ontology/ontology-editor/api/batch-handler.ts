import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { publishWorkflow } from "#app/workflow/index.js";

import { ONTOLOGY_EDITOR } from "../core/processor/editor.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { batchRoute } from "./batch-route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleBatchOntologyEditor = app.openapi(batchRoute, async (c) => {
    const payload = c.req.valid("json");

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ONTOLOGY_EDITOR,
        payload,
    });

    return c.json({ workflowId }, 202);
});
