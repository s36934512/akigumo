import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./archive-create.route.js";
import { createArchive } from "./archive-create.service.js";

export const archiveCreateRouter = createRouter().openapi(route, async (c) => {
    const workflowId = await createArchive(c.req.valid("json"));

    return c.json({ workflowId }, 202);
});
