import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./concept-create.schema.js";

export const route = createRoute({
    method: "post",
    path: "/concept/create",
    summary: "批次建立 Concept",
    description: "建立 Concept 與各自的初始狀態",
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
            description: "請求成功，回傳流程追蹤 ID",
        },
        400: {
            description: "請求格式錯誤",
        },
    },
});
