import { Injectable, inject } from "@angular/core";
import {
    injectMutation,
    QueryClient,
} from "@tanstack/angular-query-experimental";

import { archiveQueryKey } from "#app/entities/archive/model/archive.query";
import type { PostApiV1ArchiveCreateBody } from "#app/shared/api/model";

import { CreateArchiveApi } from "./create-archive.api";

@Injectable()
export class CreateArchiveMutation {
    private readonly createArchiveApi = inject(CreateArchiveApi);
    private readonly queryClient = inject(QueryClient);

    readonly create = injectMutation(() => ({
        mutationFn: (input: PostApiV1ArchiveCreateBody) =>
            this.createArchiveApi.create(input),
        onSuccess: () =>
            this.queryClient.invalidateQueries({
                queryKey: archiveQueryKey,
            }),
    }));
}
