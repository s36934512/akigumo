import { createRoute } from "@hono/zod-openapi";

import {
    RequestSchema,
    ResponseSchema,
} from "./archive-concept-pair.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/concept-pair",
    summary: "建立 Concept 配對關聯",
    description: "提交 Concept 配對關聯建立請求，並回傳流程追蹤 ID。",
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
