import { HTTPException } from "hono/http-exception";

import { createRouter } from "#app/infrastructure/http/router.js";

import { batchRoute, route } from "./archive-by-id.route.js";
import { getArchiveListById } from "./archive-by-id.service.js";

export const archiveByIdRouter = createRouter()
    .openapi(route, async (c) => {
        const payload = c.req.valid("json");

        const result = await getArchiveListById([payload]);

        if (!result.length) {
            throw new HTTPException(404);
        }

        return c.json(result, 200);
    })

    .openapi(batchRoute, async (c) => {
        const payload = c.req.valid("json");

        const result = await getArchiveListById(payload);

        if (!result.length) {
            throw new HTTPException(404);
        }

        return c.json(result, 200);
    });
