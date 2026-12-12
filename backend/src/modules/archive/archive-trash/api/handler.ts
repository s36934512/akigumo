import type { HttpBindings } from "@hono/node-server";
import { OpenAPIHono } from "@hono/zod-openapi";

import { getTrashChildren, getTrashRootList } from "../core/service.js";
import { route } from "./route.js";
import { QueryArchiveTrashTypeSchema } from "./schema.js";

const app = new OpenAPIHono<{ Bindings: HttpBindings }>();

export const handleArchiveTrash = app.openapi(route, async (c) => {
    const payload = c.req.valid("json");

    switch (payload.type) {
        case QueryArchiveTrashTypeSchema.enum.TRASH: {
            const result = await getTrashRootList(payload);
            return c.json(result, 200);
        }

        case QueryArchiveTrashTypeSchema.enum.TRASH_CHILDREN: {
            const result = await getTrashChildren(
                payload.deletionId,
                payload.parentId,
            );
            return c.json(result, 200);
        }
    }

    return c.json(archiveList, 200);
});
