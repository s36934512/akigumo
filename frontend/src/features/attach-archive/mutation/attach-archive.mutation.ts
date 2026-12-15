import { inject } from "@angular/core";
import { injectMutation, QueryClient } from "@tanstack/angular-query";

import { archiveQueryKey } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveAttachBody } from "#app/shared/api/model";

export function injectAttachArchiveMutation() {
    const api = inject(DefaultService);
    const client = inject(QueryClient);

    return injectMutation(() => ({
        mutationFn: (input: PostApiV1ArchiveAttachBody) =>
            api.postApiV1ArchiveAttach(input),
        onSuccess: () =>
            client.invalidateQueries({ queryKey: archiveQueryKey }),
    }));
}
