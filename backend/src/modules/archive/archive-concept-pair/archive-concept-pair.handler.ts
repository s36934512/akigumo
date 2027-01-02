import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./archive-concept-pair.route.js";
import { publishArchiveConceptPair } from "./archive-concept-pair.service.js";

export const archiveConceptPairRouter = createRouter().openapi(
    route,
    async (c) => {
        const payload = c.req.valid("json");

        const workflowId = await publishArchiveConceptPair(payload);

        return c.json({ workflowId }, 202);
    },
);
