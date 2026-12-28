import { createRoute } from "@hono/zod-openapi";
import {
    ImpressionPageSchema,
    ImpressionQuerySchema,
} from "../../activity.schema.js";
export const route = createRoute({
    method: "post",
    path: "/activity/impressions/list",
    summary: "曝光紀錄",
    request: {
        body: {
            required: true,
            content: { "application/json": { schema: ImpressionQuerySchema } },
        },
    },
    responses: {
        200: {
            description: "曝光紀錄",
            content: { "application/json": { schema: ImpressionPageSchema } },
        },
    },
});
