import { Component, inject } from "@angular/core";
import { injectQuery } from "@tanstack/angular-query-experimental";

import { StatisticsQuery } from "#app/entities/statistics";

@Component({
    selector: "page-statistics",
    standalone: true,
    templateUrl: "./statistics.component.html",
})
export class StatisticsPageComponent {
    private readonly statisticsQuery = inject(StatisticsQuery);

    readonly overview = injectQuery(() => this.statisticsQuery.overview());

    protected formatBytes(value: string): string {
        const bytes = BigInt(value);
        const units = ["B", "KB", "MB", "GB", "TB", "PB"];

        let unitIndex = 0;
        let divisor = 1n;

        while (bytes >= divisor * 1024n && unitIndex < units.length - 1) {
            divisor *= 1024n;
            unitIndex++;
        }

        if (unitIndex === 0) {
            return `${bytes} B`;
        }

        const whole = bytes / divisor;
        const decimal = ((bytes % divisor) * 10n) / divisor;

        return `${whole}.${decimal} ${units[unitIndex]}`;
    }

    protected getPercentage(count: number, total: number): number {
        if (total === 0) {
            return 0;
        }

        return Math.round((count / total) * 100);
    }
}
