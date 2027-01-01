import { createRoute } from "@hono/zod-openapi";

import { createWorkflowStatusRoute } from "#app/workflow/status/route.js";

import { RequestSchema, ResponseSchema } from "./batch.schema.js";

export const route = createRoute({
    method: "patch",
    path: "/archive/concept/batch",
    tags: ["Archive"],
    summary: "批次變更 Archive 的直接 Concept 關聯",
    request: {
        body: {
            required: true,
            content: {
                "application/json": { schema: RequestSchema },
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
