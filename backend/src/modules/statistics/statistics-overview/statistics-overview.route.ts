import { createRoute } from "@hono/zod-openapi";

import { StatisticsOverviewSchema } from "./statistics-overview.schema.js";

export const route = createRoute({
    method: "get",
    path: "/statistics/overview",
    summary: "取得系統統計總覽",
    description: "取得 Archive、File 與 Concept 的統計資料。",
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: StatisticsOverviewSchema,
                },
            },
            description: "成功取得統計總覽",
        },
    },
});
