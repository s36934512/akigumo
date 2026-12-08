import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import type { PostApiV1OntologyQueryBody } from "#app/shared/api/model";

@Service()
export class ConceptApi {
    private readonly defaultService = inject(DefaultService);

    public getList(query: PostApiV1OntologyQueryBody) {
        return this.defaultService.postApiV1OntologyQuery(query);
    }

    public getRelationship(conceptId: string) {
        return this.defaultService.postApiV1OntologyRelationship({
            conceptId,
        });
    }
}
