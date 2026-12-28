import { createRouter } from "#app/infrastructure/http/router.js";

import { searchGlobal } from "./global-search.service.js";
import { route } from "./global-search.route.js";

export const globalSearchRouter = createRouter().openapi(route, async (c) => {
    try {
        return c.json(await searchGlobal(c.req.valid("json")), 200);
    } catch (error) {
        console.error("Global search failed", error);
        return c.json({ message: "SEARCH_UNAVAILABLE" }, 503);
    }
});
