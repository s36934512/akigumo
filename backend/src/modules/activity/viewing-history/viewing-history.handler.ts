import { createRouter } from "#app/infrastructure/http/router.js";
import { route } from "./viewing-history.route.js";
import { listHistory } from "./viewing-history.service.js";
export const listHistoryRouter = createRouter().openapi(route, async (c) =>
    c.json(await listHistory(c.req.valid("json")), 200),
);
