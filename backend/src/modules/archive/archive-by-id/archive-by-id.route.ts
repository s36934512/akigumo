import { createRoute } from "@hono/zod-openapi";

import {
    RequestBatchSchema,
    RequestSchema,
    ResponseSchema,
} from "./archive-by-id.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/id",
    summary: "取得 Archive 結構",
    description: "根據 Archive ID 取得 Archive 詳細資料及其結構。",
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
        200: {
            content: {
                "application/json": {
                    schema: ResponseSchema,
                },
            },
            description: "成功取得 Archive 結構。",
        },
        404: {
            description: "找不到指定的 Archive。",
        },
    },
});

export const batchRoute = createRoute({
    method: "post",
    path: "/archive/id/batch",
    summary: "批次取得 Archive 結構",
    description: "根據 Archive ID 取得 Archive 詳細資料及其結構。",
    request: {
        body: {
            content: {
                "application/json": {
                    schema: RequestBatchSchema,
                },
            },
        },
    },
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: ResponseSchema,
                },
            },
            description: "成功取得 Archive 結構。",
        },
        404: {
            description: "找不到指定的 Archive。",
        },
    },
});
