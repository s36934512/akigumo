import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./archive-by-concept.route.js";
import { getArchiveByConcept } from "./archive-by-concept.service.js";

export const archiveByConceptRouter = createRouter().openapi(
    route,
    async (c) => {
        const payload = c.req.valid("json");

        const result = await getArchiveByConcept(payload);

        return c.json(result, 200);
    },
);
