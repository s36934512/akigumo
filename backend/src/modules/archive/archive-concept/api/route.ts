import { createRoute } from "@hono/zod-openapi";
import { z } from "zod";

import { BatchRequestSchema, RequestSchema, ResponseSchema } from "./schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/concept",
    summary: "建立 Archive 與 Concept 的關聯",
    description: "提交 Archive 與 Concept 的關聯建立請求，並回傳流程追蹤 ID。",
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
        202: {
            content: {
                "application/json": {
                    schema: ResponseSchema,
                },
            },
            description: "請求已接受，回傳流程追蹤 ID。",
        },
        400: {
            description: "請求格式錯誤。",
        },
    },
});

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

export const statusRoute = createRoute({
    method: "get",
    path: "/archive/concept/batch/{workflowId}",
    summary: "查詢關聯變更結果",
    request: { params: ResponseSchema },
    responses: {
        200: {
            description: "工作狀態",
            content: {
                "application/json": {
                    schema: z.object({ status: z.enum(["PENDING", "SUCCESS", "FAILED"]) }),
                },
            },
        },
        404: { description: "找不到關聯工作" },
    },
});
