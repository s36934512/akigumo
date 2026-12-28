import { createRoute } from "@hono/zod-openapi";
import { HistoryPageSchema, PageSchema } from "../activity.schema.js";
export const route = createRoute({
    method: "post",
    path: "/activity/history",
    summary: "觀看紀錄",
    request: {
        body: {
            required: true,
            content: { "application/json": { schema: PageSchema } },
        },
    },
    responses: {
        200: {
            description: "觀看紀錄",
            content: { "application/json": { schema: HistoryPageSchema } },
        },
    },
});
