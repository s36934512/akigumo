import { inject, Service } from "@angular/core";
import { infiniteQueryOptions, queryOptions } from "@tanstack/angular-query";

import type { PostApiV1ArchiveTrashQueryBody } from "#app/shared/api/model";
import { ArchiveApi } from "../api/archive.api";
import {
    type ArchiveTrashChildrenFilter,
    type ArchiveTrashFilter,
    archiveInfiniteTrashChildrenQueryKey,
    archiveInfiniteTrashQueryKey,
    archiveTrashQueryKey,
} from "./archive.key";

@Service()
export class ArchiveTrashQuery {
    private readonly archiveApi = inject(ArchiveApi);

    public trash(query: PostApiV1ArchiveTrashQueryBody) {
        return queryOptions({
            queryKey: archiveTrashQueryKey(query),
            queryFn: () => this.archiveApi.getTrash(query),
        });
    }

    public infiniteTrash(
        filter: ArchiveTrashFilter | ArchiveTrashChildrenFilter,
    ) {
        return infiniteQueryOptions({
            queryKey:
                filter.type === "TRASH"
                    ? archiveInfiniteTrashQueryKey(filter)
                    : archiveInfiniteTrashChildrenQueryKey(filter),
            queryFn: ({ pageParam }) =>
                this.archiveApi.getTrash({ ...filter, page: pageParam }),
            initialPageParam: 1,
            getNextPageParam: ({ pagination }) =>
                pagination.hasNextPage ? pagination.page + 1 : undefined,
        });
    }
}
