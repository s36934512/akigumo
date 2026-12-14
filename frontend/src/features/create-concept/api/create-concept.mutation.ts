import { Injectable, inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";
import type { PostApiV1OntologyRegistryBodyItem } from "#app/shared/api/model";

import { CreateConceptApi } from "./create-concept.api";

@Injectable()
export class CreateConceptMutation {
    private readonly createConceptApi = inject(CreateConceptApi);

    readonly create = injectMutation(() => ({
        mutationFn: (input: PostApiV1OntologyRegistryBodyItem[]) =>
            this.createConceptApi.create(input),
    }));
}
