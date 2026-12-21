import { inject, Service } from "@angular/core";
import { infiniteQueryOptions, queryOptions } from "@tanstack/angular-query";

import type { PostApiV1OntologyQueryBody } from "#app/shared/api/model";
import { ConceptApi } from "../api/concept.api";
import {
    conceptInfiniteListQueryKey,
    conceptListQueryKey,
    conceptNeighborsQueryKey,
    conceptRelationshipQueryKey,
    conceptRootQueryKey,
} from "./concept.key";

@Service()
export class ConceptQuery {
    private readonly conceptApi = inject(ConceptApi);

    public equivalence(conceptId: string) {
        return queryOptions({
            queryKey: ["concept", "equivalence", conceptId],
            queryFn: () => this.conceptApi.getEquivalence(conceptId),
        });
    }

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
            queryKey: conceptRootQueryKey,
            initialPageParam: 1,
            queryFn: ({ pageParam }) => this.conceptApi.getRoot(pageParam),
            getNextPageParam: ({ isolated, keyOnly }, _, page) =>
                isolated.pagination.hasNextPage ||
                keyOnly.pagination.hasNextPage
                    ? page + 1
                    : undefined,
        });
    }

    public neighbors(conceptId: string, includeEquivalent = false) {
        return infiniteQueryOptions({
            queryKey: includeEquivalent
                ? [...conceptNeighborsQueryKey(conceptId), true]
                : conceptNeighborsQueryKey(conceptId),
            initialPageParam: "",
            queryFn: ({ pageParam }) =>
                this.conceptApi.getNeighbors(
                    conceptId,
                    pageParam,
                    includeEquivalent,
                ),
            getNextPageParam: ({ pagination }) =>
                pagination.hasNextPage ? pagination.nextCursor : undefined,
        });
    }

    public relationship(conceptId: string, includeEquivalent = false) {
        return queryOptions({
            queryKey: includeEquivalent
                ? [...conceptRelationshipQueryKey(conceptId), true]
                : conceptRelationshipQueryKey(conceptId),
            queryFn: () =>
                this.conceptApi.getRelationship(conceptId, includeEquivalent),
        });
    }
}
