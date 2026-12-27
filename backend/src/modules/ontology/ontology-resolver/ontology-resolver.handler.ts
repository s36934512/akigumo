import { createRouter } from "#app/infrastructure/http/router.js";

import { ontologyResolverProcessor } from "./ontology-resolver.processor.js";
import { route } from "./ontology-resolver.route.js";

export const ontologyResolverRouter = createRouter().openapi(
    route,
    async (c) => {
        const body = c.req.valid("json");

        const result = await ontologyResolverProcessor(body);

        return c.json({ operation: body.operation, data: result }, 200);
    },
);
