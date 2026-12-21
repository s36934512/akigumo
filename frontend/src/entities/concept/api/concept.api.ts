import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import {
    PostApiV1OntologyQuery200,
    PostApiV1OntologyRelationship200,
    PostApiV1OntologyResolver200,
} from "#app/shared/api/generated-zod/model";
import type {
    PostApiV1OntologyQueryBody,
    PostApiV1OntologyResolverBody,
} from "#app/shared/api/model";

@Service()
export class ConceptApi {
    private readonly defaultService = inject(DefaultService);

    public async getEquivalence(conceptId: string) {
        return this.defaultService.getApiV1OntologyEquivalence({ conceptId });
    }

    public async getList(query: PostApiV1OntologyQueryBody) {
        const response =
            await this.defaultService.postApiV1OntologyQuery(query);

        return PostApiV1OntologyQuery200.parse(response);
    }

    public async getRoot(page: number) {
        const response = await this.resolveConcept({
            operation: "ROOT",
            isolated: { page },
            keyOnly: { page },
        });
        if (response.operation !== "ROOT") throw new Error("ROOT 回應類型不符");
        return response.data;
    }

    public async getNeighbors(
        conceptId: string,
        cursor: string,
        includeEquivalent = false,
    ) {
        const response = await this.resolveConcept({
            operation: "NEIGHBORS",
            conceptId,
            cursor: cursor || undefined,
            ...(includeEquivalent ? { includeEquivalent } : {}),
        });
        if (response.operation !== "NEIGHBORS")
            throw new Error("NEIGHBORS 回應類型不符");
        return response.data;
    }

    private async resolveConcept(query: PostApiV1OntologyResolverBody) {
        // The handler currently returns the branch data directly.
        const response: unknown =
            await this.defaultService.postApiV1OntologyResolver(query);
        return PostApiV1OntologyResolver200.parse(
            response && typeof response === "object" && "operation" in response
                ? response
                : { operation: query.operation, data: response },
        );
    }

    public async getRelationship(conceptId: string, includeEquivalent = false) {
        const response =
            await this.defaultService.postApiV1OntologyRelationship({
                conceptId,
                ...(includeEquivalent ? { includeEquivalent } : {}),
            });

        return PostApiV1OntologyRelationship200.parse(response);
    }
}
