import { inject, type Signal } from "@angular/core";
import { injectQuery } from "@tanstack/angular-query";
import { DefaultService } from "#app/shared/api";
import { PostApiV1ArchiveUploadPlan200 } from "#app/shared/api/generated-zod/model";

export const planKey = (id: string) => ["upload-plan", id] as const;
export function injectUploadPlan(id: Signal<string>) {
    const api = inject(DefaultService);
    return injectQuery(() => {
        const planId = id();
        return {
            queryKey: planKey(planId),
            enabled: !!planId,
            retry: 1,
            gcTime: 0,
            queryFn: async () =>
                PostApiV1ArchiveUploadPlan200.parse(
                    await api.postApiV1ArchiveUploadPlan({
                        command: "READ",
                        planId,
                    }),
                ),
            refetchInterval: (query) => {
                const status = query.state.data?.status;
                if (status === "READY") return 30000;
                return status === "PREPARING" || status === "EXECUTING"
                    ? 1500
                    : false;
            },
        };
    });
}
