import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";

@Service()
export class StatisticsApi {
    private readonly defaultService = inject(DefaultService);

    public getOverview() {
        return this.defaultService.getApiV1StatisticsOverview();
    }
}
