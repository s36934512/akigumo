import { createRouter } from "#app/infrastructure/http/router.js";

import { queryArchive } from "../core/service.js";
import { route } from "./route.js";

export const archiveQueryRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const result = await queryArchive(payload);

    return c.json(result, 200);
});
