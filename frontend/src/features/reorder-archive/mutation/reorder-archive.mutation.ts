import { inject } from "@angular/core";
import { injectMutation, QueryClient } from "@tanstack/angular-query";

import { archiveQueryKey } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveReorderBody } from "#app/shared/api/model";

export function injectReorderArchiveMutation() {
    const api = inject(DefaultService);
    const client = inject(QueryClient);

    return injectMutation(() => ({
        mutationFn: (input: PostApiV1ArchiveReorderBody) =>
            api.postApiV1ArchiveReorder(input),
        onSuccess: () => {
            void client.invalidateQueries({ queryKey: archiveQueryKey });
        },
    }));
}
