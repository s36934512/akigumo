import { createRoute, z } from "@hono/zod-openapi";

import {
    GlobalSearchRequestSchema,
    GlobalSearchResponseSchema,
} from "./global-search.schema.js";

export const route = createRoute({
    method: "post",
    path: "/search",
    tags: ["Search"],
    summary: "全域搜尋 Archive 與 Concept",
    description:
        "每個搜尋索引最多取前 100 筆候選結果，並依命中的 Concept 展開最多 100 筆關聯 Archive。" +
        "僅回傳目前可見的實體及有效狀態，Archive 直接命中優先於 Concept 關聯命中。" +
        "各組獨立限制回傳筆數，returnedCount 不代表總命中數。" +
        "truncated 表示候選集或回傳筆數受到限制。" +
        "UNSPECIFIED 表示無欄位位置資訊。",
    request: {
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: GlobalSearchRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: "分組搜尋結果",
            content: {
                "application/json": {
                    schema: GlobalSearchResponseSchema,
                },
            },
        },
        400: { description: "搜尋條件錯誤" },
        503: {
            description: "搜尋服務暫時無法使用",
            content: {
                "application/json": {
                    schema: z.object({
                        message: z.enum([
                            "SEARCH_UNAVAILABLE",
                            "ARCHIVE_PROJECTION_STALE",
                            "CONCEPT_PROJECTION_STALE",
                        ]),
                    }),
                },
            },
        },
    },
});
