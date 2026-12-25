import { createRouter } from "#app/infrastructure/http/router.js";
import { handlePlanCommand } from "../core/plan/service.js";
import { createPlan } from "../core/plan/store.js";
import { planRoute, route } from "./route.js";

export const archiveUploadIntentRouter = createRouter().openapi(
    route,
    async (c) => c.json(await createPlan(c.req.valid("json")), 200),
);

export const archiveUploadPlanRouter = createRouter().openapi(
    planRoute,
    async (c) => c.json(await handlePlanCommand(c.req.valid("json")), 200),
);
