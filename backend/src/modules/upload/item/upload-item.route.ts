import { createRoute, z } from "@hono/zod-openapi";

import { sessionParams } from "../session/upload-session.schema.js";
import {
    createItemBody,
    itemPageQuery,
    itemPageResponse,
    itemPreviewResponse,
    itemResponse,
} from "./upload-item.schema.js";

const path = "/archive/upload-sessions/{sessionId}/items";
const errorResponseMap = {
    400: { description: "無效的參數或上層目錄" },
    404: { description: "找不到工作階段" },
    409: { description: "工作階段已關閉或過期" },
};

export const createItemRoute = createRoute({
    method: "post",
    path,
    summary: "建立暫存檔案或目錄項目",
    request: {
        params: sessionParams,
        body: {
            required: true,
            content: { "application/json": { schema: createItemBody } },
        },
    },
    responses: {
        201: {
            description: "上傳項目",
            content: { "application/json": { schema: itemResponse } },
        },
        ...errorResponseMap,
    },
});

export const listItemsRoute = createRoute({
    method: "get",
    path,
    summary: "列出工作階段內的上傳項目",
    request: { params: sessionParams },
    responses: {
        200: {
            description: "上傳項目清單",
            content: { "application/json": { schema: itemResponse.array() } },
        },
        ...errorResponseMap,
    },
});

export const removeItemRoute = createRoute({
    method: "delete",
    path: `${path}/{itemId}`,
    summary: "移除不受保護的暫存項目",
    request: { params: sessionParams.extend({ itemId: z.uuid() }) },
    responses: {
        200: {
            description: "已移除的上傳項目",
            content: { "application/json": { schema: itemResponse } },
        },
        ...errorResponseMap,
    },
});

export const listItemChildrenRoute = createRoute({
    method: "get",
    path: `${path}/{itemId}/children`,
    summary: "查詢目錄子項目",
    request: {
        params: z.object({ sessionId: z.uuid(), itemId: z.uuid() }),
        query: itemPageQuery,
    },
    responses: {
        200: {
            description: "子項目分頁",
            content: { "application/json": { schema: itemPageResponse } },
        },
        ...errorResponseMap,
    },
});

export const previewItemRoute = createRoute({
    method: "get",
    path: `${path}/{itemId}/preview`,
    summary: "取得暫存檔案預覽資料",
    request: { params: z.object({ sessionId: z.uuid(), itemId: z.uuid() }) },
    responses: {
        200: {
            description: "預覽資料",
            content: { "application/json": { schema: itemPreviewResponse } },
        },
        ...errorResponseMap,
    },
});
