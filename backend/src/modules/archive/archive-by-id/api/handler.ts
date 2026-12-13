import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { getArchiveListById } from "../core/service.js";
import { route } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveById = app.openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const archiveDetail = await getArchiveListById([payload]);

    if (!archiveDetail) {
        return c.body(null, 404);
    }

    return c.json(archiveDetail, 200);
});
