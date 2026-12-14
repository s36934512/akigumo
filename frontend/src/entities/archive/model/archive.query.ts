import { DestroyRef, inject, Service } from "@angular/core";
import {
    infiniteQueryOptions,
    QueryClient,
    queryOptions,
    skipToken,
} from "@tanstack/angular-query";

import type {
    PostApiV1ArchiveOrderListBody,
    PostApiV1ArchiveTrashQueryBody,
} from "#app/shared/api/model";

import {
    ArchiveApi,
    type ArchiveCollectionFilter,
    ArchiveCursorError,
} from "../api/archive.api";
import type {
    ArchiveTrashChildrenInfiniteQuery,
    ArchiveTrashInfiniteQuery,
} from "./archive.schema";

export const archiveQueryKey = ["archive"] as const;

export const archiveReferenceQueryKey = (conceptId: string) =>
    [...archiveQueryKey, "reference", conceptId] as const;

export const archiveDetailQueryKey = (archiveId: string) =>
    [...archiveQueryKey, "detail", archiveId] as const;

export const archiveTrashQueryKey = (query: PostApiV1ArchiveTrashQueryBody) =>
    [...archiveQueryKey, "trash", query] as const;

export const archiveInfiniteTrashQueryKey = (
    query: Omit<PostApiV1ArchiveTrashQueryBody, "page">,
) => [...archiveQueryKey, "infinite-trash", query] as const;

export const archiveInfiniteTrashChildrenQueryKey = (
    query: ArchiveTrashChildrenInfiniteQuery,
) => [...archiveQueryKey, "infinite-trash-children", query] as const;

export const archiveOrderListQueryKey = (
    query: PostApiV1ArchiveOrderListBody,
) => [...archiveQueryKey, "order-list", query] as const;

export function mergeArchiveList<T extends { archive: { id: string } }>(
    pageList: readonly { archiveList: T[] }[] = [],
): T[] {
    const archiveMap = new Map<string, T>();
    for (const page of pageList) {
        for (const item of page.archiveList) {
            archiveMap.set(item.archive.id, item);
        }
    }
    return [...archiveMap.values()];
}

@Service()
export class ArchiveQuery {
    private readonly archiveApi = inject(ArchiveApi);

    constructor() {
        const client = inject(QueryClient);
        // Reset the failed window only. First-page failures never become cursor errors.
        const unsubscribe = client.getQueryCache().subscribe((event) => {
            if (
                event.type === "updated" &&
                event.action.type === "error" &&
                event.action.error instanceof ArchiveCursorError
            ) {
                void client.resetQueries({
                    queryKey: event.query.queryKey,
                    exact: true,
                });
            }
        });
        inject(DestroyRef).onDestroy(unsubscribe);
    }

    public referenceByConcept(conceptId: string) {
        return queryOptions({
            queryKey: archiveReferenceQueryKey(conceptId),
            queryFn: () => this.archiveApi.getReferenceByConcept(conceptId),
        });
    }

    public detail(archiveId: string | null) {
        return queryOptions({
            queryKey: archiveId
                ? archiveDetailQueryKey(archiveId)
                : [...archiveQueryKey, "detail", "disabled"],
            queryFn: archiveId
                ? () => {
                      return this.archiveApi.getById(archiveId);
                  }
                : skipToken,
        });
    }

    public trash(query: PostApiV1ArchiveTrashQueryBody) {
        return queryOptions({
            queryKey: archiveTrashQueryKey(query),
            queryFn: async () => this.archiveApi.getTrash(query),
        });
    }

    public orderList(query: PostApiV1ArchiveOrderListBody) {
        return queryOptions({
            queryKey: archiveOrderListQueryKey(query),
            queryFn: () => this.archiveApi.getOrderList(query),
        });
    }

    public collection(filter: ArchiveCollectionFilter) {
        return queryOptions({
            queryKey: [...archiveQueryKey, "collection", filter],
            queryFn: () => this.archiveApi.query(filter),
        });
    }

    public infiniteCollection(filter: ArchiveCollectionFilter, maxPages = 0) {
        const initialCursor: string | null = null;
        return infiniteQueryOptions({
            queryKey: [
                ...archiveQueryKey,
                "infinite-collection",
                filter,
                maxPages,
            ],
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

    public infiniteTrash(query: ArchiveTrashInfiniteQuery) {
        return infiniteQueryOptions({
            queryKey: archiveInfiniteTrashQueryKey(query),
            queryFn: ({ pageParam }) =>
                this.archiveApi.getTrash({
                    ...query,
                    page: pageParam,
                }),
            initialPageParam: 1,
            getNextPageParam: (lastPage) =>
                lastPage.pagination.hasNextPage
                    ? lastPage.pagination.page + 1
                    : undefined,
        });
    }

    public infiniteTrashChildren(query: ArchiveTrashChildrenInfiniteQuery) {
        return infiniteQueryOptions({
            queryKey: archiveInfiniteTrashChildrenQueryKey(query),
            queryFn: ({ pageParam }) =>
                this.archiveApi.getTrash({
                    ...query,
                    page: pageParam,
                }),
            initialPageParam: 1,
            getNextPageParam: (lastPage) =>
                lastPage.pagination.hasNextPage
                    ? lastPage.pagination.page + 1
                    : undefined,
        });
    }
}
