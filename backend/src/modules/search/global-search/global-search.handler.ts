import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./global-search.route.js";
import { searchGlobal } from "./global-search.service.js";

export const globalSearchRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const result = await searchGlobal(payload);

    return c.json(result, 200);
});
