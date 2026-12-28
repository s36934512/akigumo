import { createRouter } from "#app/infrastructure/http/router.js";

import { queryStatisticsOverview } from "./statistics-overview.service.js";
import { route } from "./statistics-overview.route.js";

export const statisticsOverviewRouter = createRouter().openapi(
    route,
    async (c) => {
        const result = await queryStatisticsOverview();

        return c.json(result, 200);
    },
);
