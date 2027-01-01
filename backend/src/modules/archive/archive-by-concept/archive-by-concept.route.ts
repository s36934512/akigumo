import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./archive-by-concept.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/reference",
    tags: ["Archive"],
    summary: "查詢引用指定 Concept 的 Archive",
    description:
        "查詢目前引用指定 Concept 的可見 Archive，可選擇包含等價 Concept。結果去重後依 Archive ID 升冪排序，頁碼從 1 開始。",
    request: {
        body: {
            required: true,
            content: {
                "application/json": { schema: RequestSchema },
            },
        },
    },
    responses: {
        200: {
            description: "成功取得 Archive 清單。",
            content: {
                "application/json": { schema: ResponseSchema },
            },
        },
        503: { description: "Archive 狀態投影不完整。" },
    },
});
