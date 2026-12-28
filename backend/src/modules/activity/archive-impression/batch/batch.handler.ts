import { createRouter } from "#app/infrastructure/http/router.js";
import { route } from "./batch.route.js";
import { recordImpressionBatch } from "./batch.service.js";
export const recordImpressionBatchRouter = createRouter().openapi(
    route,
    async (c) => c.json(await recordImpressionBatch(c.req.valid("json")), 200),
);
