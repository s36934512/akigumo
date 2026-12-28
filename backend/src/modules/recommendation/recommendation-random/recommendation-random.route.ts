import { createRoute } from "@hono/zod-openapi";
import {
    RecommendationResultSchema,
    RecommendationSchema,
} from "./recommendation-random.schema.js";
export const route = createRoute({
    method: "post",
    path: "/recommendation/random",
    summary: "隨機推薦 Archive",
    request: {
        body: {
            required: true,
            content: { "application/json": { schema: RecommendationSchema } },
        },
    },
    responses: {
        200: {
            description: "隨機推薦 Archive",
            content: {
                "application/json": { schema: RecommendationResultSchema },
            },
        },
    },
});
