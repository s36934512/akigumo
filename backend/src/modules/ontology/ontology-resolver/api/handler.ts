import { createRouter } from "#app/infrastructure/http/router.js";

import { ontologyResolverProcessor } from "../core/processors/resolver.js";
import { route } from "./route.js";

export const ontologyResolverRouter = createRouter().openapi(
    route,
    async (c) => {
        const body = c.req.valid("json");

        const result = await ontologyResolverProcessor(body);

        return c.json({ operation: body.operation, data: result }, 200);
    },
);
