import { inject, Service, type Signal } from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import { infiniteQueryOptions, queryOptions } from "@tanstack/angular-query";
import { debounceTime, distinctUntilChanged, map } from "rxjs";

import type { PostApiV1OntologyQueryBody } from "#app/shared/api/model";

import { ConceptApi } from "../api/concept.api";

export function createConceptSearch(keyword: Signal<string>) {
    return toSignal(
        toObservable(keyword).pipe(
            map((value) => value.trim()),
            debounceTime(250),
            distinctUntilChanged(),
        ),
        { initialValue: "" },
    );
}

export const conceptQueryKey = ["concept"] as const;

export const conceptListQueryKey = (query: PostApiV1OntologyQueryBody) =>
    [...conceptQueryKey, "list", query] as const;

export const conceptRelationshipQueryKey = (conceptId: string) =>
    [...conceptQueryKey, "relationship", conceptId] as const;

export const conceptInfiniteListQueryKey = (
    query: Omit<PostApiV1OntologyQueryBody, "page">,
) => [...conceptQueryKey, "infinite-list", query] as const;

@Service()
export class ConceptQuery {
    private readonly conceptApi = inject(ConceptApi);

    public list(query: PostApiV1OntologyQueryBody) {
        return queryOptions({
            queryKey: conceptListQueryKey(query),
            queryFn: () => this.conceptApi.getList(query),
        });
    }

    public infiniteList(query: Omit<PostApiV1OntologyQueryBody, "page">) {
        return infiniteQueryOptions({
            queryKey: conceptInfiniteListQueryKey(query),
            queryFn: ({ pageParam }) =>
                this.conceptApi.getList({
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

    public root() {
        return infiniteQueryOptions({
            queryKey: [...conceptQueryKey, "root"],
            initialPageParam: 1,
            queryFn: async ({ pageParam }) => {
                const response = await this.conceptApi.resolveConcept({
                    operation: "ROOT",
                    isolated: { page: pageParam },
                    keyOnly: { page: pageParam },
                });
                if (response.operation !== "ROOT")
                    throw new Error("ROOT 回應類型不符");
                return response.data;
            },
            getNextPageParam: ({ isolated, keyOnly }, _, page) =>
                isolated.pagination.hasNextPage ||
                keyOnly.pagination.hasNextPage
                    ? page + 1
                    : undefined,
        });
    }

    public neighbors(conceptId: string) {
        return infiniteQueryOptions({
            queryKey: [...conceptQueryKey, "neighbors", conceptId],
            initialPageParam: "",
            queryFn: async ({ pageParam }) => {
                const response = await this.conceptApi.resolveConcept({
                    operation: "NEIGHBORS",
                    conceptId,
                    cursor: pageParam || undefined,
                });
                if (response.operation !== "NEIGHBORS")
                    throw new Error("NEIGHBORS 回應類型不符");
                return response.data;
            },
            getNextPageParam: ({ pagination }) =>
                pagination.hasNextPage ? pagination.nextCursor : undefined,
        });
    }

    public relationship(conceptId: string) {
        return queryOptions({
            queryKey: conceptRelationshipQueryKey(conceptId),

            enabled: !!conceptId,

            queryFn: () => this.conceptApi.getRelationship(conceptId),
        });
    }
}
