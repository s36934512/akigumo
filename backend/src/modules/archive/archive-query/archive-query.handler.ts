import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./archive-query.route.js";
import { listArchive } from "./list-archive/list-archive.service.js";

export const archiveQueryRouter = createRouter().openapi(route, async (c) => {
    const { query } = c.req.valid("json");

    const data = await listArchive(query);

    return c.json({ type: query.type, data }, 200);
});
