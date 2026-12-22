import { createRoute } from "@hono/zod-openapi";

import {
    RequestSchema,
    ResponseSchema,
    StatusSchema,
    CandidateRequestSchema,
    CandidateResponseSchema,
} from "./schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/attach",
    summary: "將既有 Archive 附加至 Parent",
    description: "將所有子項目加入每個 Parent，保留原有位置。單一 parent 欄位僅供舊版使用。",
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
        202: {
            content: {
                "application/json": {
                    schema: ResponseSchema,
                },
            },
            description: "Archive 附加工作已接受",
        },
    },
});
export const statusRoute = createRoute({
    method: "get",
    path: "/archive/attach/{workflowId}",
    summary: "查詢 Archive 加入結果",
    request: { params: ResponseSchema },
    responses: {
        200: {
            content: { "application/json": { schema: StatusSchema } },
            description: "加入工作狀態",
        },
        404: { description: "找不到加入工作" },
    },
});

export const candidateRoute = createRoute({
    method: "post",
    path: "/archive/attach/candidates",
    summary: "檢查可加入的位置與既有關係",
    request: { body: { content: { "application/json": { schema: CandidateRequestSchema } } } },
    responses: {
        200: {
            content: { "application/json": { schema: CandidateResponseSchema } },
            description: "可用候選項目",
        },
    },
});
