import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./archive-order.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/order-list",
    tags: ["Archive"],
    summary: "取得 Archive 排序清單",
    description:
        "取得指定 Parent 底下所有有效 Archive 的排序 ID 清單及集合版本，用於排序操作與並行控制。",
    request: {
        body: {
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
            description: "成功取得排序清單",
        },
        400: { description: "請求格式錯誤" },
        404: { description: "找不到指定的 Parent" },
    },
});
