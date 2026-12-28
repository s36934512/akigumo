import { inject, Service } from "@angular/core";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1RecommendationRandomBody } from "#app/shared/api/model";
import { PostApiV1RecommendationRandom200 } from "#app/shared/api/generated-zod/model";
export type RecommendationInput = PostApiV1RecommendationRandomBody;
@Service()
export class RecommendationApi {
    private readonly client = inject(DefaultService);
    async generate(input: RecommendationInput) {
        return PostApiV1RecommendationRandom200.parse(
            await this.client.postApiV1RecommendationRandom(input),
        ).archiveList;
    }
}
