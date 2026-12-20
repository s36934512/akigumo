import { DestroyRef, inject, Service } from "@angular/core";
import {
    type InfiniteData,
    infiniteQueryOptions,
    type Query,
    QueryClient,
    queryOptions,
} from "@tanstack/angular-query";

import type { PostApiV1ArchiveOrderListBody } from "#app/shared/api/model";
import {
    ArchiveApi,
    type ArchiveCollectionFilter,
    ArchiveCursorError,
} from "../api/archive.api";
import {
    archiveCollectionQueryKey,
    archiveInfiniteCollectionPrefix,
    archiveInfiniteCollectionQueryKey,
    archiveOrderListQueryKey,
} from "./archive.key";

import {
    ArchivePrefetch,
    archivePrefetchConfig,
    type Direction,
    getArchiveCursor,
} from "./archive-prefetch.query";

type ArchiveWindow = InfiniteData<Awaited<ReturnType<ArchiveApi["query"]>>>;

@Service()
export class ArchiveCollectionQuery {
    private readonly archiveApi = inject(ArchiveApi);

    private readonly client = inject(QueryClient);
    private readonly prefetchMap = new WeakMap<Query, ArchivePrefetch>();

    constructor() {
        const unsubscribe = this.client.getQueryCache().subscribe((event) => {
            const query = event.query;
            const prefetch = this.prefetchMap.get(query);
            if (!prefetch) return;

            if (
                event.type === "removed" ||
                (event.type === "observerRemoved" &&
                    !query.getObserversCount()) ||
                (event.type === "updated" &&
                    (event.action.type === "invalidate" ||
                        (event.action.type === "success" &&
                            event.action.manual) ||
                        event.action.type === "setState" ||
                        (event.action.type === "fetch" &&
                            !query.state.fetchMeta?.fetchMore)))
            ) {
                prefetch.clear();
                this.prefetchMap.delete(query);
            } else if (
                event.type === "updated" &&
                event.action.type === "success" &&
                query.isActive()
            ) {
                const data = this.client.getQueryData<ArchiveWindow>(
                    query.queryKey,
                );
                if (data) prefetch.prefetch(data.pages);
            }
        });
        inject(DestroyRef).onDestroy(unsubscribe);
    }

    public orderList(query: PostApiV1ArchiveOrderListBody) {
        return queryOptions({
            queryKey: archiveOrderListQueryKey(query),
            queryFn: () => this.archiveApi.getOrderList(query),
        });
    }

    public async resetOrder(parent: PostApiV1ArchiveOrderListBody["parent"]) {
        const scope = parent.type === "ROOT"
            ? parent
            : { type: "PARENT" as const, parentId: parent.archiveId };
        // Refetching an evicted window would start from a stale pageParam.
        // Reset also discards both prefetch chains via the cache subscription.
        await Promise.all([
            this.client.resetQueries({ queryKey: archiveOrderListQueryKey({ parent }) }),
            this.client.resetQueries({ queryKey: archiveCollectionQueryKey({ scope }) }),
            this.client.resetQueries({
                queryKey: archiveInfiniteCollectionPrefix({ scope }),
            }),
        ]);
    }

    public collection(filter: ArchiveCollectionFilter) {
        return queryOptions({
            queryKey: archiveCollectionQueryKey(filter),
            queryFn: () => this.archiveApi.query(filter),
        });
    }

    // Read ahead without advancing or evicting pages in the visible window.
    public async loadNextArchivePage(
        filter: ArchiveCollectionFilter,
        maxPages: number,
        cursor: string,
    ) {
        const query = this.client.getQueryCache().find({
            queryKey: archiveInfiniteCollectionQueryKey(filter, maxPages),
            exact: true,
        });
        if (!query) return undefined;

        return this.getArchivePrefetch(query, filter, {
            forward: 0,
            backward: 0,
        }).loadPage(cursor, "forward");
    }

    private getArchivePrefetch(
        query: Query,
        filter: ArchiveCollectionFilter,
        depth: Record<Direction, number>,
    ) {
        let prefetch = this.prefetchMap.get(query);
        if (!prefetch) {
            prefetch = new ArchivePrefetch(
                (cursor) => this.archiveApi.query(filter, cursor),
                depth,
            );
            this.prefetchMap.set(query, prefetch);
        }
        return prefetch;
    }

    public infiniteCollection(
        filter: ArchiveCollectionFilter,
        maxPages = 0,
        prefetchPageCount: number | Record<Direction, number> = 0,
    ) {
        const limitDepth = (count: number) =>
            Math.max(
                0,
                Math.min(Math.floor(count), archivePrefetchConfig.maxPageCount),
            );
        const depth =
            typeof prefetchPageCount === "number"
                ? {
                      forward: limitDepth(prefetchPageCount),
                      backward: limitDepth(prefetchPageCount),
                  }
                : {
                      forward: limitDepth(prefetchPageCount.forward),
                      backward: limitDepth(prefetchPageCount.backward),
                  };
        const queryKey = archiveInfiniteCollectionQueryKey(filter, maxPages);
        const initialCursor: string | null = null;
        return infiniteQueryOptions({
            queryKey,
            queryFn: async ({
                pageParam,
                signal,
            }: {
                pageParam: string | null;
                signal: AbortSignal;
            }) => {
                const query = this.client
                    .getQueryCache()
                    .find({ queryKey, exact: true });

                if (!query) return this.archiveApi.query(filter, pageParam);

                if (
                    !depth.forward &&
                    !depth.backward &&
                    !this.prefetchMap.has(query)
                )
                    return this.archiveApi.query(filter, pageParam);

                const prefetch = this.getArchivePrefetch(query, filter, depth);
                const direction = query.state.fetchMeta?.fetchMore?.direction;
                const page =
                    pageParam !== null && direction
                        ? await prefetch.loadPage(pageParam, direction)
                        : await this.archiveApi.query(filter, pageParam);

                signal.throwIfAborted();

                if (this.prefetchMap.get(query) !== prefetch) {
                    throw new ArchiveCursorError(
                        "Archive query invalidated during fetch",
                    );
                }
                return page;
            },
            initialPageParam: initialCursor,
            maxPages,
            gcTime: 0,
            retry: false,
            getNextPageParam: (page) => getArchiveCursor(page, "forward"),
            getPreviousPageParam: (page) => getArchiveCursor(page, "backward"),
        });
    }
}
