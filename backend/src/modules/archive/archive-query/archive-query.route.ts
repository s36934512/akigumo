import { createRoute, z } from "@hono/zod-openapi";

import { ListArchiveQuerySchema } from "./list-archive/list-archive.request-schema.js";
import { ListArchiveResponseSchema } from "./list-archive/list-archive.response-schema.js";

export const route = createRoute({
    method: "post",
    path: "/archive/query",
    tags: ["Archive"],
    summary: "查詢 Archive 清單",
    description: "Execute an Archive query.",
    request: {
        body: {
            required: true,
            content: {
                "application/json": {
                    schema: z.strictObject({ query: ListArchiveQuerySchema }),
                },
            },
        },
    },
    responses: {
        200: {
            content: {
                "application/json": { schema: ListArchiveResponseSchema },
            },
            description: "查詢成功",
        },
        404: { description: "ARCHIVE_NOT_FOUND" },
        409: { description: "CURSOR_STALE" },
        503: { description: "ARCHIVE_PROJECTION_STALE" },
        400: { description: "請求格式錯誤" },
    },
});
