import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema, StatusSchema } from "./archive-reorder.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/reorder",
    summary: "調整 Archive 排序",
    description: "提交指定 Parent 底下的完整 Archive 排序。",
    request: {
        body: {
            content: {
                "application/json": {
                    schema: RequestSchema,
                },
            },
        },
    },
    responses: {
        409: { description: "集合版本或成員已變更" },
        202: {
            content: {
                "application/json": {
                    schema: ResponseSchema,
                },
            },
            description: "排序更新工作已接受",
        },
    },
});

export const statusRoute = createRoute({
    method: "get",
    path: "/archive/reorder/{workflowId}",
    summary: "查詢 Archive 排序結果",
    request: { params: ResponseSchema },
    responses: {
        200: {
            content: { "application/json": { schema: StatusSchema } },
            description: "排序工作狀態",
        },
        404: { description: "找不到排序工作" },
    },
});
