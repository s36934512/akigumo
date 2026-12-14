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

    public async getList(query: PostApiV1OntologyQueryBody) {
        const response =
            await this.defaultService.postApiV1OntologyQuery(query);

        return PostApiV1OntologyQuery200.parse(response);
    }

    public async resolveConcept(query: PostApiV1OntologyResolverBody) {
        // The handler currently returns the branch data directly.
        const response: unknown =
            await this.defaultService.postApiV1OntologyResolver(query);
        return PostApiV1OntologyResolver200.parse(
            response && typeof response === "object" && "operation" in response
                ? response
                : { operation: query.operation, data: response },
        );
    }

    public async getRelationship(conceptId: string) {
        const response =
            await this.defaultService.postApiV1OntologyRelationship({
                conceptId,
            });

        return PostApiV1OntologyRelationship200.parse(response);
    }
}
