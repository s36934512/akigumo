import { inject, Service } from "@angular/core";
import {
    infiniteQueryOptions,
    queryOptions,
    skipToken,
} from "@tanstack/angular-query-experimental";

import type {
    PostApiV1ArchiveOrderListBody,
    PostApiV1ArchiveQueryBody,
    PostApiV1ArchiveTrashQueryBody,
} from "#app/shared/api/model";

import { ArchiveApi } from "../api/archive.api";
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

export const archiveCollectionQueryKey = (query: PostApiV1ArchiveQueryBody) =>
    [...archiveQueryKey, "collection", query] as const;

export const archiveInfiniteCollectionQueryKey = (
    query: Omit<PostApiV1ArchiveQueryBody, "page">,
) => [...archiveQueryKey, "infinite-collection", query] as const;

@Service()
export class ArchiveQuery {
    private readonly archiveApi = inject(ArchiveApi);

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

    public collection(query: PostApiV1ArchiveQueryBody) {
        return queryOptions({
            queryKey: archiveCollectionQueryKey(query),
            queryFn: () => this.fetchCollection(query),
        });
    }

    public infiniteCollection(query: Omit<PostApiV1ArchiveQueryBody, "page">) {
        return infiniteQueryOptions({
            queryKey: archiveInfiniteCollectionQueryKey(query),
            queryFn: ({ pageParam }) =>
                this.fetchCollection({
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

    public async fetchCollection(query: PostApiV1ArchiveQueryBody) {
        return this.archiveApi.query(query);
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
