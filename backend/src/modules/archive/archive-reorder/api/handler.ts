import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";

import { prisma } from "#app/infrastructure/database/prisma.js";
import { getArchiveOrderList } from "#app/modules/archive/archive-order/core/service.js";
import { publishWorkflow } from "#app/workflow/index.js";

import { ARCHIVE_REORDER } from "../core/processor/reorder.js";
import { WORKFLOW_TYPE } from "../machine/machine.js";
import { route, statusRoute } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveReorder = app.openapi(route, async (c) => {
    const payload = c.req.valid("json");
    const { collectionRevision, orderedChildIdList } =
        await getArchiveOrderList(payload);
    const requestedSet = new Set(payload.orderedArchiveIdList);
    if (
        (payload.expectedCollectionRevision !== undefined &&
            payload.expectedCollectionRevision !== collectionRevision) ||
        requestedSet.size !== orderedChildIdList.length ||
        orderedChildIdList.some((id) => !requestedSet.has(id))
    ) {
        throw new HTTPException(409, { message: "ARCHIVE_ORDER_STALE" });
    }

    const workflowId = await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: ARCHIVE_REORDER,
        // Older clients omit the revision. Still guard the queue-to-write interval.
        payload: { ...payload, expectedCollectionRevision: collectionRevision },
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
