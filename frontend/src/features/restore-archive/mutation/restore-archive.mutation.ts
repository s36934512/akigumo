import { inject } from "@angular/core";
import { injectMutation, QueryClient } from "@tanstack/angular-query";

import { archiveQueryKey } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveRestoreBodyItem } from "#app/shared/api/model";

export function injectRestoreArchiveMutation() {
    const api = inject(DefaultService);
    const client = inject(QueryClient);

    return injectMutation(() => ({
        mutationFn: (input: PostApiV1ArchiveRestoreBodyItem[]) =>
            api.postApiV1ArchiveRestore(input),
        onSuccess: () => {
            void client.invalidateQueries({ queryKey: archiveQueryKey });
        },
    }));
}
