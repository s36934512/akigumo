import {
    ArchiveCollectionItemSchema,
    ArchiveDeletionSummarySchema,
    type ArchiveDetail,
    ArchiveDetailSchema,
    ArchiveSchema,
} from "@akigumo/contracts";

import { inject, Service } from "@angular/core";
import {
    infiniteQueryOptions,
    queryOptions,
    skipToken,
} from "@tanstack/angular-query-experimental";

import type {
    PostApiV1ArchiveOrderListBody,
    PostApiV1ArchiveQueryBody,
} from "#app/shared/api/model";

import { ArchiveApi } from "../api/archive.api";

export const archiveQueryKey = ["archive"] as const;

export const archiveReferenceQueryKey = (conceptId: string) =>
    [...archiveQueryKey, "reference", conceptId] as const;

export const archiveDetailQueryKey = (archiveId: string) =>
    [...archiveQueryKey, "detail", archiveId] as const;

export const archiveTrashQueryKey = (parentId?: string) =>
    parentId
        ? ([...archiveQueryKey, "trash", parentId] as const)
        : ([...archiveQueryKey, "trash"] as const);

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
                ? async (): Promise<ArchiveDetail> => {
                      const response = await this.archiveApi.getById(archiveId);

                      return ArchiveDetailSchema.parse(response);
                  }
                : skipToken,
        });
    }

    public trash(parentId?: string) {
        return queryOptions({
            queryKey: archiveTrashQueryKey(parentId),
            queryFn: async () => {
                const response = await this.archiveApi.getTrash(parentId);

                if (response.type === "trash") {
                    return {
                        ...response,
                        deletionList: response.deletionList.map((deletion) =>
                            ArchiveDeletionSummarySchema.parse(deletion),
                        ),
                    };
                }

                return {
                    ...response,
                    archiveList: response.archiveList.map((archive) =>
                        ArchiveSchema.parse(archive),
                    ),
                };
            },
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
        const response = await this.archiveApi.query(query);

        return {
            archiveList: response.archiveList.map((item) =>
                ArchiveCollectionItemSchema.parse(item),
            ),
            pagination: response.pagination,
        };
    }
}
