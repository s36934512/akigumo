import { createRoute } from "@hono/zod-openapi";

import {
    RequestSchema,
    ResponseSchema,
} from "./archive-concept-pair.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/concept-pair",
    summary: "設定 Archive 的 Concept 鍵值",
    description:
        "同一鍵合併去重後取代完整值集合。現有鍵傳空陣列會退役目前的 Statement。",
    request: {
        body: {
            content: {
                "application/json": { schema: RequestSchema },
            },
        },
    },
    responses: {
        202: {
            content: {
                "application/json": { schema: ResponseSchema },
            },
            description: "請求已接受，回傳流程追蹤 ID。",
        },
        404: { description: "Archive 或 Concept 不可見。" },
        400: { description: "請求格式錯誤。" },
    },
});
