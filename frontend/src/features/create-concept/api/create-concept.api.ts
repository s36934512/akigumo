import { Injectable, inject } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import type { PostApiV1OntologyRegistryBodyItem } from "#app/shared/api/model";

@Injectable()
export class CreateConceptApi {
    private readonly api = inject(DefaultService);

    create(input: PostApiV1OntologyRegistryBodyItem[]) {
        return this.api.postApiV1OntologyRegistry(input);
    }
}
