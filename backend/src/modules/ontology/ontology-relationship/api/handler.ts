import { createRouter } from "#app/infrastructure/http/router.js";

import { ontologyRelationshipProcessor } from "../core/processors/relationship.js";
import { route } from "./route.js";

export const ontologyRelationshipRouter = createRouter().openapi(
    route,
    async (c) => {
        const body = c.req.valid("json");

        const result = await ontologyRelationshipProcessor(body);

        return c.json(result, 200);
    },
);
