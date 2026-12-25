import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./intent.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/intent",
    summary: "建立 Tus 上傳意圖",
    description: "在 Tus 正式開始前先保留暫存項目，確認計畫後才正式註冊。",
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
            description: "建立上傳意圖成功，回傳計畫 ID",
        },
        400: {
            description: "請求格式錯誤",
        },
    },
});
