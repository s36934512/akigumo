import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./archive-order.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/order-list",
    summary: "取得 Archive 排序清單",
    description:
        "取得指定 Parent 底下所有未刪除 Archive，依照 position 排序後回傳 ID。",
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
            description: "成功取得排序清單",
        },
        400: {
            description: "請求格式錯誤",
        },
        404: { description: "找不到指定的 Parent" },
    },
});
