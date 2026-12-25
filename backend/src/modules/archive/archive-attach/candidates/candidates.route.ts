import { createRoute } from "@hono/zod-openapi";

import {
    CandidateRequestSchema,
    CandidateResponseSchema,
} from "./candidates.schema.js";

export const candidateRoute = createRoute({
    method: "post",
    path: "/archive/attach/candidates",
    summary: "檢查可加入的位置與既有關係",
    request: {
        body: {
            content: { "application/json": { schema: CandidateRequestSchema } },
        },
    },
    responses: {
        200: {
            content: {
                "application/json": { schema: CandidateResponseSchema },
            },
            description: "可用候選項目",
        },
    },
});
