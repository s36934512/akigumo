import { createRouter } from "#app/infrastructure/http/router.js";

import { ontologyRelationshipProcessor } from "./ontology-relationship.processor.js";
import { route } from "./ontology-relationship.route.js";

export const ontologyRelationshipRouter = createRouter().openapi(
    route,
    async (c) => {
        const body = c.req.valid("json");

        const result = await ontologyRelationshipProcessor(body);

        return c.json(result, 200);
    },
);
