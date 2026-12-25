import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./archive-by-concept.route.js";
import { getArchiveByConcept } from "./archive-by-concept.service.js";

export const handleArchiveByConcept = createRouter().openapi(
    route,
    async (c) => {
        const payload = c.req.valid("json");

        const archiveList = await getArchiveByConcept(payload);

        return c.json(archiveList, 200);
    },
);
