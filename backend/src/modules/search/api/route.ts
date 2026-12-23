import { createRoute } from "@hono/zod-openapi";
import { GlobalSearchRequestSchema, GlobalSearchResponseSchema } from "./global-schema.js";
import { SearchQuerySchema, SearchResponseSchema } from "./schema.js";

export const route = createRoute({
    method: "get",
    path: "/search",
    request: {
        query: SearchQuerySchema,
    },
    responses: {
        200: {
            description: "Search results",
            content: {
                "application/json": {
                    schema: SearchResponseSchema,
                },
            },
        },
    },
});

export const globalSearchRoute = createRoute({
    method: "post",
    path: "/search",
    tags: ["Search"],
    summary: "全域搜尋 Archive 與 Concept",
    description:
        "每個索引取前 100 筆，另取最多 100 筆直接關聯 Archive。各組獨立限制，returnedCount 不代表總命中數。TEXT 表示無欄位位置資訊。",
    request: {
        body: {
            required: true,
            content: { "application/json": { schema: GlobalSearchRequestSchema } },
        },
    },
    responses: {
        200: {
            description: "分組搜尋結果",
            content: { "application/json": { schema: GlobalSearchResponseSchema } },
        },
        400: { description: "搜尋條件錯誤" },
        503: { description: "搜尋服務暫時無法使用" },
    },
});
