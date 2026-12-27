import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./edit.schema.js";

export const route = createRoute({
    method: "post",
    path: "/ontology/editor",
    summary: "更新實體的 Registry",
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
            description: "請求已接受，回傳流程追蹤 ID",
        },
        400: {
            description: "請求格式錯誤",
        },
    },
});
