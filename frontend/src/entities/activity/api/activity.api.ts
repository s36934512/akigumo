import { inject, Service } from "@angular/core";
import {
    PostApiV1ActivityHistory200,
    PostApiV1ActivityProgressList200,
    PostApiV1ActivityImpressionsList200,
} from "#app/shared/api/generated-zod/model";
import { DefaultService } from "#app/shared/api";
import type {
    PostApiV1ActivityHistoryBody,
    PostApiV1ActivityProgressListBody,
    PostApiV1ActivityProgressSaveBody,
    PostApiV1ActivityImpressionsBatchBody,
    PostApiV1ActivityImpressionsListBody,
} from "#app/shared/api/model";

export type ProgressInput = PostApiV1ActivityProgressSaveBody;
export type ImpressionInput = PostApiV1ActivityImpressionsBatchBody["eventList"][number];
export type ActivitySource = ImpressionInput["source"];

@Service()
export class ActivityApi {
    private readonly client = inject(DefaultService);
    async save(input: ProgressInput) {
        return this.client.postApiV1ActivityProgressSave(input);
    }
    async record(eventList: ImpressionInput[]) {
        return this.client.postApiV1ActivityImpressionsBatch({ eventList });
    }
    async history(input: PostApiV1ActivityHistoryBody) {
        return PostApiV1ActivityHistory200.parse(await this.client.postApiV1ActivityHistory(input));
    }
    async impressions(input: PostApiV1ActivityImpressionsListBody) {
        return PostApiV1ActivityImpressionsList200.parse(
            await this.client.postApiV1ActivityImpressionsList(input),
        );
    }
    async progress(input: PostApiV1ActivityProgressListBody) {
        return PostApiV1ActivityProgressList200.parse(
            await this.client.postApiV1ActivityProgressList(input),
        );
    }
}
