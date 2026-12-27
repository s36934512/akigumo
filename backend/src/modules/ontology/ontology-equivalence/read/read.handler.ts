import { createRouter } from "#app/infrastructure/http/router.js";

import { readRoute } from "./read.route.js";
import { getEquivalence } from "./read.service.js";

export const ontologyEquivalenceReadRouter = createRouter().openapi(
    readRoute,
    async (c) =>
        c.json(await getEquivalence(c.req.valid("query").conceptId), 200),
);
