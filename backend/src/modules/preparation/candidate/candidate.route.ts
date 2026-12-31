import { createRoute } from "@hono/zod-openapi";

import { itemParams, sessionParams } from "#app/modules/staging/index.js";
import { candidateBatchBody, candidateResponse } from "./candidate.schema.js";

const path = "/preparation/sessions/{sessionId}/items";
const responseMap = {
    200: {
        description: "查詢當下可重用或復原的正式檔案候選清單",
        content: {
            "application/json": { schema: candidateResponse.array() },
        },
    },
    400: { description: "無效的查詢參數" },
    404: { description: "找不到工作階段或其中的暫存項目" },
    409: { description: "工作階段不可用或項目並非已完成分析的檔案" },
};

export const listItemCandidatesRoute = createRoute({
    tags: ["Preparation"],
    method: "get",
    path: `${path}/{itemId}/candidates`,
    summary: "查詢單一暫存項目的正式檔案候選",
    request: { params: itemParams },
    responses: responseMap,
});

export const listBatchCandidatesRoute = createRoute({
    tags: ["Preparation"],
    method: "post",
    path: `${path}/candidates`,
    summary: "批次查詢暫存項目的正式檔案候選",
    request: {
        params: sessionParams,
        body: {
            required: true,
            content: {
                "application/json": { schema: candidateBatchBody },
            },
        },
    },
    responses: responseMap,
});
