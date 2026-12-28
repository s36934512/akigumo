import { createRouter } from "#app/infrastructure/http/router.js";

import { route } from "./statistics-overview.route.js";
import { queryStatisticsOverview } from "./statistics-overview.service.js";

export const statisticsOverviewRouter = createRouter().openapi(
    route,
    async (c) => c.json(await queryStatisticsOverview(), 200),
);
