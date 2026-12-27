import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./ontology-pair.schema.js";

export const route = createRoute({
    method: "post",
    path: "/ontology/pair",
    summary: "建立、更新或移除 Concept Statement",
    description:
        "同一 SUBJECT 與 KEY 的 VALUE 會合併去重。編輯時在同一批次移除指定 VALUE 並加入新關聯。",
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
