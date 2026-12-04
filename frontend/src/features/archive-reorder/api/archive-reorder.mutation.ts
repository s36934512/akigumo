import { Injectable, inject } from "@angular/core";
import {
    injectMutation,
    QueryClient,
} from "@tanstack/angular-query-experimental";

import { archiveQueryKey } from "#app/entities/archive/model/archive.query";
import type { PostApiV1ArchiveReorderBody } from "#app/shared/api/model";

import { ArchiveReorderApi } from "./archive-reorder.api";

@Injectable()
export class ArchiveReorderMutation {
    private readonly archiveReorderApi = inject(ArchiveReorderApi);
    private readonly queryClient = inject(QueryClient);

    readonly reorder = injectMutation(() => ({
        mutationFn: (input: PostApiV1ArchiveReorderBody) =>
            this.archiveReorderApi.reorder(input),
        onSuccess: () => {
            this.queryClient.invalidateQueries({
                queryKey: archiveQueryKey,
            });
        },
    }));
}
