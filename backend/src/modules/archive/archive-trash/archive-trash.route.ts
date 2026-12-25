import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./archive-trash.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/trash/query",
    summary: "查詢垃圾桶",
    description: "查詢已刪除的 Archive，支援搜尋、篩選及分頁。",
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
            description: "Trash contents retrieved successfully.",
        },
    },
});
