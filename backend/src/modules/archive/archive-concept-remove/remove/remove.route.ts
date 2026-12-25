import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./remove.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/concept-remove",
    summary: "移除 Archive 與 Concept 的關聯",
    description: "提交 Archive 與 Concept 的關聯移除請求，並回傳流程追蹤 ID。",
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
