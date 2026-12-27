import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./ontology-registry.schema.js";

export const route = createRoute({
    method: "post",
    path: "/ontology/registry",
    summary: "批次註冊 Concept",
    description: "建立尚未存在的 Concept",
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
