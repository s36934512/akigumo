import { createRouter } from "#app/infrastructure/http/router.js";
import { route } from "./list.route.js";
import { listProgress } from "./list.service.js";
export const listProgressRouter = createRouter().openapi(route, async (c) =>
    c.json(await listProgress(c.req.valid("json")), 200),
);
