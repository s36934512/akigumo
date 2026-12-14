import { Injectable, inject } from "@angular/core";
import { injectMutation, QueryClient } from "@tanstack/angular-query";

import { archiveQueryKey } from "#app/entities/archive/model/archive.query";
import type { DeleteApiV1ArchiveBody } from "#app/shared/api/model";

import { ArchiveDeleteApi } from "./archive-delete.api";

@Injectable()
export class ArchiveDeleteMutation {
    private readonly archiveDeleteApi = inject(ArchiveDeleteApi);
    private readonly queryClient = inject(QueryClient);

    readonly delete = injectMutation(() => ({
        mutationFn: (input: DeleteApiV1ArchiveBody) =>
            this.archiveDeleteApi.delete(input),
        onSuccess: () =>
            this.queryClient.invalidateQueries({ queryKey: archiveQueryKey }),
    }));
}
