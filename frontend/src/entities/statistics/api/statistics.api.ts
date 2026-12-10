import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import { GetApiV1StatisticsOverview200 } from "#app/shared/api/generated-zod/model";

@Service()
export class StatisticsApi {
    private readonly defaultService = inject(DefaultService);

    public async getOverview() {
        const response = await this.defaultService.getApiV1StatisticsOverview();

        return GetApiV1StatisticsOverview200.parse(response);
    }
}
