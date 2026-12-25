import { createRoute } from "@hono/zod-openapi";

import { ArchiveCoverInputSchema } from "#app/modules/graph/graph-sync/task/archive-cover.js";
import { WorkflowResponseSchema } from "#app/shared/schema/index.js";

export const updateRoute = createRoute({
    method: "post",
    path: "/archive/cover/update",
    summary: "依序指定封面，空陣列恢復自動封面",
    request: {
        body: {
            required: true,
            content: {
                "application/json": { schema: ArchiveCoverInputSchema },
            },
        },
    },
    responses: {
        202: {
            description: "已接受更新",
            content: { "application/json": { schema: WorkflowResponseSchema } },
        },
        400: { description: "無效的封面圖片" },
    },
});
