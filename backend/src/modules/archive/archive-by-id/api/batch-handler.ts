import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { getArchiveListById } from "../core/service.js";
import { batchRoute } from "./batch-route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleBatchArchiveById = app.openapi(batchRoute, async (c) => {
    const payload = c.req.valid("json");

    const archiveDetail = await getArchiveListById(payload);

    if (!archiveDetail) {
        return c.body(null, 404);
    }

    return c.json(archiveDetail, 200);
});
