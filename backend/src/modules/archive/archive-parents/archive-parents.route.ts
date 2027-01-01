import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./archive-parents.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/parents",
    tags: ["Archive"],
    summary: "取得指定 Archive 的有效直接父節點",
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
            description: "有效的直接父節點清單，包含 Archive 與 ROOT",
        },
        400: { description: "請求格式錯誤" },
    },
});
