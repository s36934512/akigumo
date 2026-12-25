import { createRoute } from "@hono/zod-openapi";

import { WorkflowResponseSchema } from "#app/shared/schema/index.js";
import { WorkflowStatusSchema } from "./schema.js";

export function createWorkflowStatusRoute<
    Path extends `/${string}/{workflowId}`,
>(options: {
    path: Path;
    summary: string;
    statusDescription: string;
    notFoundDescription: string;
}) {
    return createRoute({
        method: "get",
        path: options.path,
        summary: options.summary,
        request: { params: WorkflowResponseSchema },
        responses: {
            200: {
                content: {
                    "application/json": { schema: WorkflowStatusSchema },
                },
                description: options.statusDescription,
            },
            404: { description: options.notFoundDescription },
        },
    });
}
