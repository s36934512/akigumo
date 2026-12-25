import type { HttpBindings } from "@hono/node-server";
import type { RouteHandler } from "@hono/zod-openapi";
import { HTTPException } from "hono/http-exception";

import type { createWorkflowStatusRoute } from "./route.js";
import { getWorkflowStatus } from "./service.js";

export function createWorkflowStatusHandler(
    workflowType: string,
): RouteHandler<
    ReturnType<typeof createWorkflowStatusRoute>,
    { Bindings: HttpBindings }
> {
    return async (c) => {
        const { workflowId } = c.req.valid("param");
        const status = await getWorkflowStatus({ workflowId, workflowType });
        if (status === null) throw new HTTPException(404);
        return c.json({ status }, 200);
    };
}
