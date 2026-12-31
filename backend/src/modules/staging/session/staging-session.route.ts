import { createRoute } from "@hono/zod-openapi";

import {
    sessionDetailResponse,
    sessionListQuery,
    sessionPageResponse,
    sessionParams,
    sessionResponse,
} from "./staging-session.schema.js";

const path = "/staging/sessions";
const tags = ["Staging"];
const sessionResult = {
    description: "暫存工作階段",
    content: {
        "application/json": {
            schema: sessionResponse,
        },
    },
};

export const createSessionRoute = createRoute({
    method: "post",
    path,
    tags,
    summary: "建立暫存工作階段",
    responses: { 201: sessionResult },
});

export const listSessionRoute = createRoute({
    method: "post",
    path: `${path}/query`,
    tags,
    summary: "查詢暫存工作階段列表",
    request: {
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: sessionListQuery,
                },
            },
        },
    },
    responses: {
        200: {
            description: "工作階段分頁",
            content: {
                "application/json": {
                    schema: sessionPageResponse,
                },
            },
        },
    },
});

export const getSessionRoute = createRoute({
    method: "get",
    path: `${path}/{sessionId}`,
    tags,
    summary: "查詢並延長暫存工作階段",
    request: { params: sessionParams },
    responses: {
        200: sessionResult,
        400: { description: "無效的識別碼" },
        404: { description: "找不到工作階段" },
        409: { description: "工作階段已關閉或過期" },
    },
});

export const getSessionDetailRoute = createRoute({
    method: "get",
    path: `${path}/{sessionId}/detail`,
    tags,
    summary: "查詢暫存工作階段摘要",
    request: { params: sessionParams },
    responses: {
        200: {
            description: "工作階段摘要",
            content: {
                "application/json": {
                    schema: sessionDetailResponse,
                },
            },
        },
        404: { description: "找不到工作階段" },
    },
});

export const closeSessionRoute = createRoute({
    method: "post",
    path: `${path}/{sessionId}/close`,
    tags,
    summary: "結束暫存工作階段",
    request: { params: sessionParams },
    responses: {
        200: sessionResult,
        404: { description: "找不到工作階段" },
        409: { description: "工作階段無法結束" },
    },
});

export const cancelSessionRoute = createRoute({
    method: "post",
    path: `${path}/{sessionId}/cancel`,
    tags,
    summary: "放棄暫存工作階段",
    request: { params: sessionParams },
    responses: {
        200: sessionResult,
        404: { description: "找不到工作階段" },
        409: { description: "工作階段無法放棄" },
    },
});
