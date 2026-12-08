import { inject, Service } from "@angular/core";
import {
    infiniteQueryOptions,
    queryOptions,
} from "@tanstack/angular-query-experimental";

import type { PostApiV1OntologyQueryBody } from "#app/shared/api/model";

import { ConceptApi } from "../api/concept.api";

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

    public relationship(conceptId: string) {
        return queryOptions({
            queryKey: conceptRelationshipQueryKey(conceptId),

            enabled: !!conceptId,

            queryFn: () => this.conceptApi.getRelationship(conceptId),
        });
    }
}
