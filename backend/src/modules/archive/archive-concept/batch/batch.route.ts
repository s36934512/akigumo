import { createRoute } from "@hono/zod-openapi";

import { WorkflowResponseSchema as ResponseSchema } from "#app/shared/schema/index.js";
import { createWorkflowStatusRoute } from "#app/workflow/status/route.js";

import { BatchRequestSchema } from "./batch.schema.js";

export const batchRoute = createRoute({
    method: "patch",
    path: "/archive/concept/batch",
    summary: "批次變更 Archive 的直接 Concept 關聯",
    request: {
        body: {
            required: true,
            content: {
                "application/json": { schema: BatchRequestSchema },
            },
        },
    },
    responses: {
        202: {
            description: "已接受變更",
            content: {
                "application/json": { schema: ResponseSchema },
            },
        },
        400: { description: "無效的關聯變更" },
        404: { description: "Archive 或 Concept 不存在" },
    },
});

export const statusRoute = createWorkflowStatusRoute({
    path: "/archive/concept/batch/{workflowId}",
    summary: "查詢關聯變更結果",
    statusDescription: "工作狀態",
    notFoundDescription: "找不到關聯工作",
});
