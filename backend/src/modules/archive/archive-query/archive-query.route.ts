import { createRoute } from "@hono/zod-openapi";

import {
    ArchiveQueryRequestSchema,
    ArchiveQueryResponseSchema,
} from "./archive-query.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/query",
    summary: "Query archives",
    description: "Execute an Archive query.",
    request: {
        body: {
            content: {
                "application/json": {
                    schema: ArchiveQueryRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: ArchiveQueryResponseSchema,
                },
            },
            description: "查詢成功",
        },
        400: {
            description: "請求格式錯誤",
        },
    },
});
