import { createRoute } from "@hono/zod-openapi";

import { itemParams, sessionParams } from "#app/modules/staging/index.js";

import { taskParams, taskResponse } from "./preparation.schema.js";

const errorMap = {
    400: { description: "參數錯誤" },
    404: { description: "找不到工作階段、項目或任務" },
    409: { description: "工作階段、項目或任務狀態不符" },
};
const taskResult = {
    200: {
        description: "準備任務",
        content: {
            "application/json": { schema: taskResponse },
        },
    },
    ...errorMap,
};

export const listTasksRoute = createRoute({
    tags: ["Preparation"],
    method: "get",
    path: "/preparation/sessions/{sessionId}/tasks",
    summary: "查詢暫存準備任務",
    request: { params: sessionParams },
    responses: {
        200: {
            description: "準備任務清單",
            content: {
                "application/json": { schema: taskResponse.array() },
            },
        },
        ...errorMap,
    },
});

export const extractRoute = createRoute({
    tags: ["Preparation"],
    method: "post",
    path: "/preparation/sessions/{sessionId}/items/{itemId}/extract",
    summary: "要求解壓縮或取得既有任務",
    request: { params: itemParams },
    responses: taskResult,
});

export const retryRoute = createRoute({
    tags: ["Preparation"],
    method: "post",
    path: "/preparation/sessions/{sessionId}/tasks/{taskId}/retry",
    summary: "重試失敗或已取消的任務",
    request: { params: taskParams },
    responses: taskResult,
});

export const cancelRoute = createRoute({
    tags: ["Preparation"],
    method: "post",
    path: "/preparation/sessions/{sessionId}/tasks/{taskId}/cancel",
    summary: "取消解壓縮",
    request: { params: taskParams },
    responses: taskResult,
});
