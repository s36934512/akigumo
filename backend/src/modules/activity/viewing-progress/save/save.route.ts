import { createRoute } from "@hono/zod-openapi";
import {
    SaveProgressSchema,
    WriteResultSchema,
} from "../../activity.schema.js";
export const route = createRoute({
    method: "post",
    path: "/activity/progress/save",
    summary: "儲存觀看進度與工作階段",
    request: {
        body: {
            required: true,
            content: { "application/json": { schema: SaveProgressSchema } },
        },
    },
    responses: {
        200: {
            description: "儲存觀看進度與工作階段",
            content: { "application/json": { schema: WriteResultSchema } },
        },
        409: { description: "工作階段識別碼衝突" },
    },
});
