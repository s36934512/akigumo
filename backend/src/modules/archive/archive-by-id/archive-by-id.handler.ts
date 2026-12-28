import { createRouter } from "#app/infrastructure/http/router.js";

import { batchRoute, route } from "./archive-by-id.route.js";
import { getArchiveListById } from "./archive-by-id.service.js";

export const archiveByIdRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const result = await getArchiveListById([payload]);

    return c.json(result, 200);
});

export const archiveByIdBatchRouter = createRouter().openapi(
    batchRoute,
    async (c) => {
        const payload = c.req.valid("json");

        const result = await getArchiveListById(payload);

        return c.json(result, 200);
    },
);
