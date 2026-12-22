import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { publishWorkflow } from "#app/workflow/index.js";

import { getAttachCandidateList } from "../core/candidates.js";
import { ARCHIVE_ATTACH } from "../core/processor/workflow-input.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { candidateRoute, route, statusRoute } from "./route.js";
import { AttachInputSchema } from "./schema.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveAttach = app.openapi(route, async (c) => {
    const payload = AttachInputSchema.parse(c.req.valid("json"));

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_ATTACH,
        payload,
    });

    return c.json({ workflowId }, 202);
});

app.openapi(statusRoute, async (c) => {
    const { workflowId } = c.req.valid("param");
    const state = await prisma.workflowState.findUnique({
        where: { id: workflowId, workflowType: WORKFLOW_TYPE },
        select: { status: true, lastError: true },
    });
    if (!state) throw new HTTPException(404);
    const status =
        state.status === "SUCCESS"
            ? "SUCCESS"
            : state.status === "FAILED" || state.lastError
              ? "FAILED"
              : "PENDING";
    return c.json({ status }, 200);
});

app.openapi(candidateRoute, async (c) =>
    c.json(await getAttachCandidateList(c.req.valid("json")), 200),
);
