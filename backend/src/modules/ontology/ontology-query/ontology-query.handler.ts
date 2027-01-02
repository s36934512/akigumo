import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./ontology-query.route.js";
import { queryConcept } from "./ontology-query.service.js";

export const ontologyQueryRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const result = await queryConcept(payload);

    return c.json(result, 200);
});
