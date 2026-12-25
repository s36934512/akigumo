import { createRouter } from "#app/infrastructure/http/router.js";

import { createPlan } from "../plan/plan.store.js";
import { route } from "./intent.route.js";

export const archiveUploadIntentRouter = createRouter().openapi(
    route,
    async (c) => c.json(await createPlan(c.req.valid("json")), 200),
);
