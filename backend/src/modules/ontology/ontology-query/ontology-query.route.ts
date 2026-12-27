import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./ontology-query.schema.js";

export const route = createRoute({
    method: "post",
    path: "/ontology/query",
    summary: "查詢 Concept",
    description: "依搜尋條件、排序及分頁取得 Concept 清單。",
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
            description: "請求成功，回傳流程追蹤 ID",
        },
        400: {
            description: "請求格式錯誤",
        },
    },
});
