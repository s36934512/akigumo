import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./concept-create.route.js";
import { createConcept } from "./concept-create.service.js";

export const conceptCreateRouter = createRouter().openapi(route, async (c) => {
    const workflowId = await createConcept(c.req.valid("json"));

    return c.json({ workflowId }, 202);
});
