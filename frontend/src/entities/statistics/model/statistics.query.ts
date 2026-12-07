import { inject, Service } from "@angular/core";
import { queryOptions } from "@tanstack/angular-query-experimental";

import { StatisticsApi } from "../api/statistics.api";

export const statisticsQueryKey = ["statistics"] as const;

export const statisticsOverviewQueryKey = [
    ...statisticsQueryKey,
    "overview",
] as const;

@Service()
export class StatisticsQuery {
    private readonly statisticsApi = inject(StatisticsApi);

    public overview() {
        return queryOptions({
            queryKey: statisticsOverviewQueryKey,

            queryFn: () => this.statisticsApi.getOverview(),
        });
    }
}
