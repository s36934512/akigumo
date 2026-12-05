import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/attach",
    summary: "將既有 Archive 加入 Parent",
    description:
        "建立 Parent 與指定 Archive 之間的包含關係，不建立或移動 Archive。",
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
            description: "Archive 加入工作已接受",
        },
    },
});
