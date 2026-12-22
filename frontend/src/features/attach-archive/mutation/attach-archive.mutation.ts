import { inject } from "@angular/core";
import { injectMutation, QueryClient } from "@tanstack/angular-query";

import { archiveQueryKey } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveAttachBody } from "#app/shared/api/model";

export function injectAttachArchiveMutation() {
    const api = inject(DefaultService);
    const client = inject(QueryClient);

    return injectMutation(() => ({
        retry: false,
        mutationFn: async (input: PostApiV1ArchiveAttachBody) => {
            const receipt = await api.postApiV1ArchiveAttach(input);
            for (let attempt = 0; attempt < 60; attempt++) {
                const { status } = await api.getApiV1ArchiveAttachWorkflowId(receipt.workflowId);
                if (status === "SUCCESS") return receipt;
                if (status === "FAILED")
                    throw new Error("加入失敗，請確認項目類型、階層和回收站狀態。");
                await new Promise((resolve) =>
                    setTimeout(resolve, Math.min(1000, 200 * (attempt + 1))),
                );
            }
            throw new Error("尚未確認結果，請稍後查看上層位置。");
        },
        onSuccess: () => client.invalidateQueries({ queryKey: archiveQueryKey }),
    }));
}
