import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./schema.js";

export const route = createRoute({
    method: "get",
    path: "/archive/reference/{conceptId}",
    summary: "List archives referencing a concept",
    description:
        "Returns the IDs of non-deleted archives that reference the specified concept.",
    request: {
        params: RequestSchema,
    },
    responses: {
        200: {
            description: "List of archives referencing the concept",
            content: {
                "application/json": {
                    schema: ResponseSchema,
                },
            },
        },
    },
});
