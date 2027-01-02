import { createRoute } from "@hono/zod-openapi";

import {
    CandidateRequestSchema,
    CandidateResponseSchema,
} from "./candidates.schema.js";

export const candidateRoute = createRoute({
    method: "post",
    path: "/archive/attach/candidates",
    tags: ["Archive"],
    summary: "查詢 Archive 加入候選項目",
    description:
        "檢查候選父項目或子項目是否符合加入條件，並回傳既有有效關係數量。查詢結果僅供預覽，實際加入時將重新驗證。",
    request: {
        body: {
            content: {
                "application/json": {
                    schema: CandidateRequestSchema,
                },
            },
        },
    },
    responses: {
        200: {
            content: {
                "application/json": {
                    schema: CandidateResponseSchema,
                },
            },
            description: "可用候選項目",
        },
        400: { description: "請求格式錯誤" },
        404: { description: "指定目標不存在或不可見" },
    },
});
