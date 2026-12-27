import { createRoute } from "@hono/zod-openapi";

import { RequestBatchSchema, ResponseSchema } from "./batch.schema.js";

export const batchRoute = createRoute({
    method: "post",
    path: "/ontology/editor/batch",
    summary: "批次修改實體的 Registry",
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
