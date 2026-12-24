import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { searchGlobal } from "../core/service.js";
import { route } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleSearchRoute = app.openapi(route, async (c) => {
    try {
        return c.json(await searchGlobal(c.req.valid("json")), 200);
    } catch (error) {
        console.error("Global search failed", error);
        return c.json({ message: "SEARCH_UNAVAILABLE" }, 503);
    }
});
