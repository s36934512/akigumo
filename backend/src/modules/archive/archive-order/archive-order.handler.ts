import { createRouter } from "#app/infrastructure/http/router.js";

import { getArchiveOrderList } from "./archive-order.service.js";
import { route } from "./archive-order.route.js";

export const archiveOrderRouter = createRouter().openapi(route, async (c) => {
    const payload = c.req.valid("json");

    const result = await getArchiveOrderList(payload);

    return c.json(result, 200);
});
