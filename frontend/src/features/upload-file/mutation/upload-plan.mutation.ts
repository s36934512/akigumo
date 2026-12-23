import { inject } from "@angular/core";
import { injectMutation, QueryClient } from "@tanstack/angular-query";
import { DefaultService } from "#app/shared/api";
import { PostApiV1ArchiveUploadPlan200 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1ArchiveUploadPlanBody } from "#app/shared/api/model";
import { planKey } from "../query/upload-plan.query";

export function injectUploadPlanMutation() {
    const client = inject(QueryClient);
    const api = inject(DefaultService);
    return injectMutation(() => ({
        mutationFn: async (body: PostApiV1ArchiveUploadPlanBody) =>
            PostApiV1ArchiveUploadPlan200.parse(
                await api.postApiV1ArchiveUploadPlan(body),
            ),
        onSuccess: async (data) => {
            const queryKey = planKey(data.planId);
            await client.cancelQueries({ queryKey });
            client.setQueryData(queryKey, data);
        },
    }));
}
