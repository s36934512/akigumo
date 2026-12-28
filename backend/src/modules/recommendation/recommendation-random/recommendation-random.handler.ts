import { createRouter } from "#app/infrastructure/http/router.js";
import { route } from "./recommendation-random.route.js";
import { recommendRandom } from "./recommendation-random.service.js";
export const recommendRandomRouter = createRouter().openapi(route, async (c) =>
    c.json(await recommendRandom(c.req.valid("json")), 200),
);
