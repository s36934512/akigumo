import { createRouter } from "#app/infrastructure/http/router.js";
import { route } from "./list.route.js";
import { listImpression } from "./list.service.js";
export const listImpressionRouter = createRouter().openapi(route, async (c) =>
    c.json(await listImpression(c.req.valid("json")), 200),
);
