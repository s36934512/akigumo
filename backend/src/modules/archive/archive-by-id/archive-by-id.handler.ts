import { createRouter } from "#app/infrastructure/http/router.js";

import { batchRoute, route } from "./archive-by-id.route.js";
import { getArchiveListById } from "./archive-by-id.service.js";

export const handleArchiveById = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const archiveDetail = await getArchiveListById([payload]);

    if (archiveDetail.length === 0) {
        return c.body(null, 404);
    }

    return c.json(archiveDetail, 200);
});

export const handleBatchArchiveById = createRouter().openapi(
    batchRoute,
    async (c) => {
        const payload = c.req.valid("json");

        const archiveDetail = await getArchiveListById(payload);

        if (!archiveDetail) {
            return c.body(null, 404);
        }

        return c.json(archiveDetail, 200);
    },
);
