import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { getArchiveById } from "../core/service.js";
import { route } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveById = app.openapi(route, async (c) => {
    const { archiveId } = c.req.valid("param");

    const archiveDetail = await getArchiveById(archiveId);

    if (!archiveDetail) {
        return c.body(null, 404);
    }

    return c.json(archiveDetail, 200);
});
