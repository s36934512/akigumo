import { createRoute } from "@hono/zod-openapi";

import {
    RequestBatchSchema,
    RequestSchema,
    ResponseSchema,
} from "./archive-by-id.schema.js";

const responses = {
    200: {
        content: {
            "application/json": { schema: ResponseSchema },
        },
        description: "成功取得 Archive 結構。",
    },
    404: { description: "找不到指定的 Archive。" },
    503: { description: "Archive 狀態或檔案投影不完整。" },
};

export const route = createRoute({
    method: "post",
    path: "/archive/id",
    tags: ["Archive"],
    summary: "取得 Archive 結構",
    description: "回傳指定的可見 Archive，未命中時回傳 404。",
    request: {
        body: {
            required: true,
            content: {
                "application/json": { schema: RequestSchema },
            },
        },
    },
    responses,
});

export const batchRoute = createRoute({
    method: "post",
    path: "/archive/id/batch",
    tags: ["Archive"],
    summary: "批次取得 Archive 結構",
    description: "依輸入順序回傳可見項目，全部未命中時回傳 404。",
    request: {
        body: {
            required: true,
            content: {
                "application/json": { schema: RequestBatchSchema },
            },
        },
    },
    responses,
});
