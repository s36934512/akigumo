import { createRouter } from "#app/infrastructure/http/router.js";

import { queryConcept } from "../core/service.js";
import { route } from "./route.js";

export const ontologyQueryRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const result = await queryConcept(payload);

    return c.json(result, 200);
});
