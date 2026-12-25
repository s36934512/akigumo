import { createRouter } from "#app/infrastructure/http/router.js";

import { queryArchive } from "./archive-query.service.js";
import { route } from "./archive-query.route.js";

export const archiveQueryRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const result = await queryArchive(payload);

    return c.json(result, 200);
});
