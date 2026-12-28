import { createRouter } from "#app/infrastructure/http/router.js";
import { route } from "./save.route.js";
import { saveProgress } from "./save.service.js";
export const saveProgressRouter = createRouter().openapi(route, async (c) =>
    c.json(await saveProgress(c.req.valid("json")), 200),
);
