import { Injectable, inject } from "@angular/core";
import {
    injectMutation,
    QueryClient,
} from "@tanstack/angular-query-experimental";

import { archiveQueryKey } from "#app/entities/archive/model/archive.query";
import type { PostApiV1ArchiveAttachBody } from "#app/shared/api/model";

import { ArchiveAttachApi } from "./archive-attach.api";

@Injectable()
export class ArchiveAttachMutation {
    private readonly archiveAttachApi = inject(ArchiveAttachApi);
    private readonly queryClient = inject(QueryClient);

    readonly attach = injectMutation(() => ({
        mutationFn: (input: PostApiV1ArchiveAttachBody) =>
            this.archiveAttachApi.attach(input),
        onSuccess: () =>
            this.queryClient.invalidateQueries({
                queryKey: archiveQueryKey,
            }),
    }));
}
