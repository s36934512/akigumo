import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./schema.js";

export const route = createRoute({
    method: "post",
    path: "/ontology/pair",
    summary: "建立、更新或移除 Concept Statement",
    description:
        "依序結束指定版本並寫入新關聯。同一 SUBJECT 與 KEY 的新值會取代舊值。變更 SUBJECT 時，將原 SUBJECT 的移除與新 SUBJECT 的寫入放在同一批次。",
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
