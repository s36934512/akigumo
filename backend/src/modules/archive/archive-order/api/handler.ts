import { createRouter } from "#app/infrastructure/http/router.js";

import { getArchiveOrderList } from "../core/service.js";
import { route } from "./route.js";

export const archiveOrderRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const result = await getArchiveOrderList(payload);

    return c.json(result, 200);
});
