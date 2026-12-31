import { createRoute, z } from "@hono/zod-openapi";

import { sessionParams } from "#app/modules/staging/index.js";

import {
    executionParams,
    executionProgressResponse,
    executionResponse,
} from "./execution.management.schema.js";

const planParams = sessionParams.extend({ planId: z.uuid() });
const errorMap = {
    404: { description: "找不到 Session、Plan 或 Execution" },
    409: { description: "Execution 狀態衝突" },
};

export const createExecutionRoute = createRoute({
    tags: ["Plan"],
    method: "post",
    path: "/plan/sessions/{sessionId}/plans/{planId}/execution",
    summary: "建立或取得 Confirmed Plan 的 ImportExecution",
    request: { params: planParams },
    responses: {
        201: {
            description: "ImportExecution",
            content: {
                "application/json": { schema: executionResponse },
            },
        },
        ...errorMap,
    },
});

export const getExecutionRoute = createRoute({
    tags: ["Plan"],
    method: "get",
    path: "/plan/sessions/{sessionId}/executions/{executionId}",
    summary: "查詢 ImportExecution",
    request: { params: executionParams },
    responses: {
        200: {
            description: "ImportExecution",
            content: {
                "application/json": { schema: executionResponse },
            },
        },
        ...errorMap,
    },
});

export const getExecutionProgressRoute = createRoute({
    tags: ["Plan"],
    method: "get",
    path: "/plan/sessions/{sessionId}/executions/{executionId}/progress",
    summary: "查詢 ImportExecution 進度與 Operation 結果",
    request: { params: executionParams },
    responses: {
        200: {
            description: "Execution 進度",
            content: {
                "application/json": { schema: executionProgressResponse },
            },
        },
        ...errorMap,
    },
});

export const retryExecutionRoute = createRoute({
    tags: ["Plan"],
    method: "post",
    path: "/plan/sessions/{sessionId}/plans/{planId}/execution/retry",
    summary: "重試 FAILED ImportExecution",
    request: { params: planParams },
    responses: {
        200: {
            description: "ImportExecution",
            content: {
                "application/json": { schema: executionResponse },
            },
        },
        ...errorMap,
    },
});

export const cancelExecutionRoute = createRoute({
    tags: ["Plan"],
    method: "post",
    path: "/plan/sessions/{sessionId}/plans/{planId}/execution/cancel",
    summary: "取消或放棄 ImportExecution",
    request: { params: planParams },
    responses: {
        200: {
            description: "ImportExecution",
            content: {
                "application/json": { schema: executionResponse },
            },
        },
        ...errorMap,
    },
});
