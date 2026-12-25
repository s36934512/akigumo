import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./archive-restore.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/restore",
    summary: "還原檔案",
    description: "提交檔案還原請求，並回傳流程追蹤 ID。",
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
