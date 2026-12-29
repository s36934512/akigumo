import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./archive-create.schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/create",
    summary: "建立 Archive",
    description: "建立一般 Archive。未指定父節點時歸屬於 Root。",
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
