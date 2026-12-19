import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { getArchiveParentList } from "../core/service.js";
import { route } from "./route.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveParents = app.openapi(route, async (c) => {
    const { archiveId } = c.req.valid("json");
    const parentList = await getArchiveParentList(archiveId);

    return c.json({ parentList }, 200);
});
