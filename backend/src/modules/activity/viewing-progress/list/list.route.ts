import { createRoute } from "@hono/zod-openapi";
import { PageSchema, ProgressPageSchema } from "../../activity.schema.js";
export const route = createRoute({
    method: "post",
    path: "/activity/progress/list",
    summary: "繼續觀看",
    request: {
        body: {
            required: true,
            content: { "application/json": { schema: PageSchema } },
        },
    },
    responses: {
        200: {
            description: "繼續觀看",
            content: { "application/json": { schema: ProgressPageSchema } },
        },
    },
});
