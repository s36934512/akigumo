import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { queryStatisticsOverview } from "../core/service.js";
import { route } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleStatisticsOverview = app.openapi(route, async (c) => {
    const result = await queryStatisticsOverview();

    return c.json(result, 200);
});
