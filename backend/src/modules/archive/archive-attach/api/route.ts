import { createRoute } from "@hono/zod-openapi";

import { RequestSchema, ResponseSchema } from "./schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/attach",
    summary: "將既有 Archive 附加至 Parent",
    description:
        "建立 Parent 與指定 Archive 之間的包含關係，不建立新的 Archive，也不變更 Archive 本身。",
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
            description: "Archive 附加工作已接受",
        },
    },
});
