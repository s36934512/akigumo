import { createRoute } from "@hono/zod-openapi";

import { sessionParams } from "../session/staging-session.schema.js";
import {
    createItemBody,
    itemPageQuery,
    itemPageResponse,
    itemParams,
    itemPreviewResponse,
    itemResponse,
    updateItemBody,
} from "./staging-item.schema.js";

const path = "/staging/sessions/{sessionId}/items";
const errorResponseMap = {
    400: { description: "無效的參數或上層目錄" },
    404: { description: "找不到工作階段或暫存項目" },
    409: { description: "工作階段不可用，或暫存項目狀態衝突" },
};

export const createItemRoute = createRoute({
    tags: ["Staging"],
    method: "post",
    path,
    summary: "建立暫存檔案或目錄項目",
    request: {
        params: sessionParams,
        body: {
            required: true,
            content: {
                "application/json": { schema: createItemBody },
            },
        },
    },
    responses: {
        201: {
            description: "暫存項目",
            content: {
                "application/json": { schema: itemResponse },
            },
        },
        ...errorResponseMap,
    },
});

export const listItemsRoute = createRoute({
    tags: ["Staging"],
    method: "get",
    path,
    summary: "列出工作階段內的暫存項目",
    request: { params: sessionParams },
    responses: {
        200: {
            description: "暫存項目清單",
            content: {
                "application/json": { schema: itemResponse.array() },
            },
        },
        ...errorResponseMap,
    },
});

const itemResult = {
    description: "暫存項目",
    content: {
        "application/json": { schema: itemResponse },
    },
};

export const getItemRoute = createRoute({
    tags: ["Staging"],
    method: "get",
    path: `${path}/{itemId}`,
    summary: "查詢暫存項目",
    request: { params: itemParams },
    responses: {
        200: itemResult,
        ...errorResponseMap,
    },
});

export const updateItemRoute = createRoute({
    tags: ["Staging"],
    method: "patch",
    path: `${path}/{itemId}`,
    summary: "重新命名或移動暫存項目",
    request: {
        params: itemParams,
        body: {
            required: true,
            content: {
                "application/json": { schema: updateItemBody },
            },
        },
    },
    responses: {
        200: itemResult,
        ...errorResponseMap,
    },
});

export const removeItemRoute = createRoute({
    tags: ["Staging"],
    method: "delete",
    path: `${path}/{itemId}`,
    summary: "移除不受保護的暫存項目",
    request: { params: itemParams },
    responses: {
        200: {
            description: "已移除的暫存項目",
            content: {
                "application/json": { schema: itemResponse },
            },
        },
        ...errorResponseMap,
    },
});

export const listItemChildrenRoute = createRoute({
    tags: ["Staging"],
    method: "get",
    path: `${path}/{itemId}/children`,
    summary: "查詢目錄子項目",
    request: {
        params: itemParams,
        query: itemPageQuery,
    },
    responses: {
        200: {
            description: "子項目分頁",
            content: {
                "application/json": { schema: itemPageResponse },
            },
        },
        ...errorResponseMap,
    },
});

export const previewItemRoute = createRoute({
    tags: ["Staging"],
    method: "get",
    path: `${path}/{itemId}/preview`,
    summary: "取得暫存檔案預覽資料",
    request: { params: itemParams },
    responses: {
        200: {
            description: "預覽資料",
            content: {
                "application/json": { schema: itemPreviewResponse },
            },
        },
        ...errorResponseMap,
    },
});
