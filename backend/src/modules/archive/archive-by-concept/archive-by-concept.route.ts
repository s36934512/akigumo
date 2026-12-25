import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./archive-by-concept.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/reference",
    summary: "List archives referencing a concept",
    description:
        "Returns the IDs of non-deleted archives that reference the specified concept.",
    request: {
        body: {
            content: {
                "application/json": {
                    schema: RequestSchema,
                },
            },
        },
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
