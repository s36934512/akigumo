import { createRoute } from "@hono/zod-openapi";
import {
    ImpressionBatchSchema,
    WriteResultSchema,
} from "../../activity.schema.js";
export const route = createRoute({
    method: "post",
    path: "/activity/impressions/batch",
    summary: "批次記錄曝光",
    request: {
        body: {
            required: true,
            content: { "application/json": { schema: ImpressionBatchSchema } },
        },
    },
    responses: {
        200: {
            description: "批次記錄曝光",
            content: { "application/json": { schema: WriteResultSchema } },
        },
    },
});
