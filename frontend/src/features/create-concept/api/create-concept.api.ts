import { Injectable, inject } from "@angular/core";
import { DefaultService } from "#app/shared/api";
import { PostApiV1OntologyRegistry202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1OntologyRegistryBodyItem } from "#app/shared/api/model";

@Injectable()
export class CreateConceptApi {
    private readonly api = inject(DefaultService);

    create(input: PostApiV1OntologyRegistryBodyItem[]) {
        return this.api
            .postApiV1OntologyRegistry(input)
            .then((response) => PostApiV1OntologyRegistry202.parse(response));
    }
}
