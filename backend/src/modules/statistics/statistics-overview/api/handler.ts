import { createRouter } from "#app/infrastructure/http/router.js";

import { queryStatisticsOverview } from "../core/service.js";
import { route } from "./route.js";

export const statisticsOverviewRouter = createRouter().openapi(
    route,
    async (c) => {
        const result = await queryStatisticsOverview();

        return c.json(result, 200);
    },
);
