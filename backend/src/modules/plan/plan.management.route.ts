import { createRoute } from "@hono/zod-openapi";

import { sessionParams } from "#app/modules/staging/index.js";

import {
    createPlanBody,
    planListQuery,
    planPageResponse,
    planParams,
    planResponse,
    planValidationResponse,
    updatePlanBody,
} from "./plan.management.schema.js";

const errorMap = {
    400: { description: "參數或 Plan Validation 失敗" },
    404: { description: "找不到 Session 或 Plan" },
    409: { description: "Session 或 Plan 狀態衝突" },
};
const listPath = "/plan/sessions/{sessionId}/plans";

export const createPlanRoute = createRoute({
    tags: ["Plan"],
    method: "post",
    path: listPath,
    summary: "建立 DRAFT ImportPlan",
    request: {
        params: sessionParams,
        body: {
            required: true,
            content: {
                "application/json": { schema: createPlanBody },
            },
        },
    },
    responses: {
        201: {
            description: "ImportPlan",
            content: {
                "application/json": { schema: planResponse },
            },
        },
        ...errorMap,
    },
});

export const listPlansRoute = createRoute({
    tags: ["Plan"],
    method: "get",
    path: listPath,
    summary: "查詢 Session 的 ImportPlan",
    request: {
        params: sessionParams,
        query: planListQuery,
    },
    responses: {
        200: {
            description: "ImportPlan 分頁",
            content: {
                "application/json": { schema: planPageResponse },
            },
        },
        ...errorMap,
    },
});

export const getPlanRoute = createRoute({
    tags: ["Plan"],
    method: "get",
    path: `${listPath}/{planId}`,
    summary: "查詢 ImportPlan",
    request: { params: planParams },
    responses: {
        200: {
            description: "ImportPlan",
            content: {
                "application/json": { schema: planResponse },
            },
        },
        ...errorMap,
    },
});

export const updatePlanRoute = createRoute({
    tags: ["Plan"],
    method: "put",
    path: `${listPath}/{planId}`,
    summary: "更新 DRAFT ImportPlan",
    request: {
        params: planParams,
        body: {
            required: true,
            content: {
                "application/json": { schema: updatePlanBody },
            },
        },
    },
    responses: {
        200: {
            description: "ImportPlan",
            content: {
                "application/json": { schema: planResponse },
            },
        },
        ...errorMap,
    },
});

export const validatePlanRoute = createRoute({
    tags: ["Plan"],
    method: "post",
    path: `${listPath}/{planId}/validate`,
    summary: "驗證 DRAFT ImportPlan",
    request: { params: planParams },
    responses: {
        200: {
            description: "Validation 結果",
            content: {
                "application/json": { schema: planValidationResponse },
            },
        },
        ...errorMap,
    },
});

export const confirmPlanRoute = createRoute({
    tags: ["Plan"],
    method: "post",
    path: `${listPath}/{planId}/confirm`,
    summary: "確認 ImportPlan",
    request: { params: planParams },
    responses: {
        200: {
            description: "已確認 ImportPlan",
            content: {
                "application/json": { schema: planResponse },
            },
        },
        ...errorMap,
    },
});

export const cancelPlanRoute = createRoute({
    tags: ["Plan"],
    method: "post",
    path: `${listPath}/{planId}/cancel`,
    summary: "取消尚未執行的 ImportPlan",
    request: { params: planParams },
    responses: {
        200: {
            description: "已取消 ImportPlan",
            content: {
                "application/json": { schema: planResponse },
            },
        },
        ...errorMap,
    },
});
