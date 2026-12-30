import { createRoute, z } from "@hono/zod-openapi";

import { itemParams, itemResponse } from "../item/upload-item.schema.js";

export const receiveItemRoute = createRoute({
    method: "put",
    path: "/archive/upload-sessions/{sessionId}/items/{itemId}/content",
    summary: "串流接收完整的暫存檔案",
    request: {
        params: itemParams,
        body: {
            required: true,
            content: {
                "application/octet-stream": {
                    schema: z.string().openapi({ format: "binary" }),
                },
            },
        },
    },
    responses: {
        200: {
            description: "接收完成",
            content: { "application/json": { schema: itemResponse } },
        },
        400: { description: "參數或傳輸長度不符" },
        404: { description: "找不到工作階段或項目" },
        409: { description: "工作階段或項目狀態不允許接收" },
        415: { description: "請使用 application/octet-stream" },
    },
});
