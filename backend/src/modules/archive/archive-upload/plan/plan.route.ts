import { createRoute } from "@hono/zod-openapi";

import { PlanRequest, PlanResponse } from "./plan.schema.js";

export const planRoute = createRoute({
    method: "post",
    path: "/archive/upload-plan",
    summary: "讀取、確認、重試或取消上傳計畫",
    request: {
        body: {
            required: true,
            content: { "application/json": { schema: PlanRequest } },
        },
    },
    responses: {
        200: {
            description: "上傳計畫",
            content: { "application/json": { schema: PlanResponse } },
        },
        400: { description: "無效調整" },
        404: { description: "無此計畫" },
        409: { description: "計畫狀態已變更" },
    },
});
