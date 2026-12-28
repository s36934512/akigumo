import { createRouter } from "#app/infrastructure/http/router.js";

import { batchRoute, route } from "./archive-by-id.route.js";
import { getArchiveListById } from "./archive-by-id.service.js";

export const handleArchiveById = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");
    const archiveList = await getArchiveListById([payload]);

    return c.json(archiveList, 200);
});

export const handleBatchArchiveById = createRouter().openapi(
    batchRoute,
    async (c) => {
        const payload = c.req.valid("json");
        const archiveList = await getArchiveListById(payload);

        return c.json(archiveList, 200);
    },
);
