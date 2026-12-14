import { inject, Service } from "@angular/core";
import { infiniteQueryOptions, queryOptions } from "@tanstack/angular-query";

import type { PostApiV1ArchiveOrderListBody } from "#app/shared/api/model";
import { ArchiveApi, type ArchiveCollectionFilter } from "../api/archive.api";
import {
    archiveCollectionQueryKey,
    archiveInfiniteCollectionQueryKey,
    archiveOrderListQueryKey,
} from "./archive.key";

@Service()
export class ArchiveCollectionQuery {
    private readonly archiveApi = inject(ArchiveApi);

    public orderList(query: PostApiV1ArchiveOrderListBody) {
        return queryOptions({
            queryKey: archiveOrderListQueryKey(query),
            queryFn: () => this.archiveApi.getOrderList(query),
        });
    }

    public collection(filter: ArchiveCollectionFilter) {
        return queryOptions({
            queryKey: archiveCollectionQueryKey(filter),
            queryFn: () => this.archiveApi.query(filter),
        });
    }

    public infiniteCollection(filter: ArchiveCollectionFilter, maxPages = 0) {
        const initialCursor: string | null = null;
        return infiniteQueryOptions({
            queryKey: archiveInfiniteCollectionQueryKey(filter, maxPages),
            queryFn: ({ pageParam }: { pageParam: string | null }) =>
                this.archiveApi.query(filter, pageParam),
            initialPageParam: initialCursor,
            maxPages,
            gcTime: 0,
            retry: false,
            getNextPageParam: (page) =>
                page.pagination.hasNextPage ? page.pagination.nextCursor : null,
            getPreviousPageParam: (page) =>
                page.pagination.hasPreviousPage
                    ? page.pagination.previousCursor
                    : null,
        });
    }
}
