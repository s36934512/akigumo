import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { getArchiveOrderList } from "../core/service.js";
import { route } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveOrder = app.openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const result = await getArchiveOrderList(payload);

    return c.json(result, 200);
});
