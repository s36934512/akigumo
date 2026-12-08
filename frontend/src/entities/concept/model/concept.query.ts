import { inject, Service } from "@angular/core";
import { queryOptions } from "@tanstack/angular-query-experimental";

import type { PostApiV1OntologyQueryBody } from "#app/shared/api/model";

import { ConceptApi } from "../api/concept.api";

export const conceptQueryKey = ["concept"] as const;

export const conceptListQueryKey = (query: PostApiV1OntologyQueryBody) =>
    [...conceptQueryKey, "list", query] as const;

export const conceptRelationshipQueryKey = (conceptId: string) =>
    [...conceptQueryKey, "relationship", conceptId] as const;

@Service()
export class ConceptQuery {
    private readonly conceptApi = inject(ConceptApi);

    public list(query: PostApiV1OntologyQueryBody) {
        return queryOptions({
            queryKey: conceptListQueryKey(query),

            queryFn: () => this.conceptApi.getList(query),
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
