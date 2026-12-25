import { createRoute } from "@hono/zod-openapi";
import { PlanRequest, PlanResponse } from "../core/plan/schema.js";

import { RequestSchema, ResponseSchema } from "./schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/intent",
    summary: "建立 Tus 上傳意圖",
    description: "在 Tus 正式開始前先保留暫存項目，確認計畫後才正式註冊。",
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
        200: {
            content: {
                "application/json": {
                    schema: ResponseSchema,
                },
            },
            description: "建立上傳意圖成功，回傳計畫 ID",
        },
        400: {
            description: "請求格式錯誤",
        },
    },
});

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
