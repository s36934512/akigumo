import { Component, inject } from "@angular/core";
import { injectQuery } from "@tanstack/angular-query";

import { StatisticsQuery } from "#app/entities/statistics";

import { FileSizePipe } from "./file-size.pipe";

@Component({
    selector: "page-statistics",
    imports: [FileSizePipe],
    templateUrl: "./statistics-page.component.html",
})
export class StatisticsPageComponent {
    private readonly statisticsQuery = inject(StatisticsQuery);

    readonly overview = injectQuery(() => this.statisticsQuery.overview());

    protected getPercentage(count: number, total: number): number {
        if (total === 0) {
            return 0;
        }

        return Math.round((count / total) * 100);
    }
}
