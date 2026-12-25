import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./archive-create.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/create",
    summary: "建立 Archive",
    description: "建立空的 WORK、SERIES 或 COLLECTION Archive，並指定 Parent。",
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
        202: {
            content: {
                "application/json": {
                    schema: ResponseSchema,
                },
            },
            description: "Archive 建立工作已接受。",
        },
    },
});
