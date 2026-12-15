import { inject } from "@angular/core";
import { injectMutation, QueryClient } from "@tanstack/angular-query";

import { archiveQueryKey } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveCreateBody } from "#app/shared/api/model";

export function injectCreateArchiveMutation() {
    const api = inject(DefaultService);
    const client = inject(QueryClient);

    return injectMutation(() => ({
        mutationFn: (input: PostApiV1ArchiveCreateBody) =>
            api.postApiV1ArchiveCreate(input),
        onSuccess: () =>
            client.invalidateQueries({ queryKey: archiveQueryKey }),
    }));
}
