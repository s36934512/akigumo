import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { queryArchive } from "../core/service.js";
import { route } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveQuery = app.openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const result = await queryArchive(payload);

    return c.json(result, 200);
});
