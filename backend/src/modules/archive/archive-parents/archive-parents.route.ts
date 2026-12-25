import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./archive-parents.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/parents",
    summary: "取得直接包含指定 Archive 的上層 Archive 與 ROOT",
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
            content: {
                "application/json": { schema: ResponseSchema },
            },
            description: "有效的直接歸屬清單",
        },
        400: { description: "請求格式錯誤" },
        503: { description: "上層 Archive 資料尚未同步" },
    },
});
