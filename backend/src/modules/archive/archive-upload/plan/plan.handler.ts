import { createRouter } from "#app/infrastructure/http/router.js";

import { planRoute } from "./plan.route.js";
import { handlePlanCommand } from "./plan.service.js";

export const archiveUploadPlanRouter = createRouter().openapi(
    planRoute,
    async (c) => c.json(await handlePlanCommand(c.req.valid("json")), 200),
);
