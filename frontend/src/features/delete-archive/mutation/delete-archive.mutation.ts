import { inject } from "@angular/core";
import { injectMutation, QueryClient } from "@tanstack/angular-query";

import { archiveQueryKey } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import type { DeleteApiV1ArchiveBody } from "#app/shared/api/model";

export function injectDeleteArchiveMutation() {
    const api = inject(DefaultService);
    const client = inject(QueryClient);

    return injectMutation(() => ({
        mutationFn: (input: DeleteApiV1ArchiveBody) =>
            api.deleteApiV1Archive(input),
        onSuccess: () =>
            client.invalidateQueries({ queryKey: archiveQueryKey }),
    }));
}
