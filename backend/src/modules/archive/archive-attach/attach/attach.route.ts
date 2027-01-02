import { createRoute } from "@hono/zod-openapi";

import { createWorkflowStatusRoute } from "#app/workflow/status/route.js";

import { RequestSchema, ResponseSchema } from "./attach.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/attach",
    tags: ["Archive"],
    summary: "將既有 Archive 附加至 Parent",
    description: "將所有子項目加入每個 Parent，保留原有位置。",
    request: {
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: RequestSchema,
                },
            },
        },
    },
    responses: {
        202: {
            content: {
                "application/json": {
                    schema: ResponseSchema,
                },
            },
            description: "Archive 附加工作已接受",
        },
    },
});

export const statusRoute = createWorkflowStatusRoute({
    path: "/archive/attach/{workflowId}",
    summary: "查詢 Archive 加入結果",
    statusDescription: "加入工作狀態",
    notFoundDescription: "找不到加入工作",
});
