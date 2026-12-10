import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import {
    PostApiV1OntologyQuery200,
    PostApiV1OntologyRelationship200,
} from "#app/shared/api/generated-zod/model";
import type { PostApiV1OntologyQueryBody } from "#app/shared/api/model";

@Service()
export class ConceptApi {
    private readonly defaultService = inject(DefaultService);

    public async getList(query: PostApiV1OntologyQueryBody) {
        const response =
            await this.defaultService.postApiV1OntologyQuery(query);

        return PostApiV1OntologyQuery200.parse(response);
    }

    public async getRelationship(conceptId: string) {
        const response =
            await this.defaultService.postApiV1OntologyRelationship({
                conceptId,
            });

        return PostApiV1OntologyRelationship200.parse(response);
    }
}
