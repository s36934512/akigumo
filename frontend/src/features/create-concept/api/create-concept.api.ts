import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import { PostApiV1OntologyRegistry202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1OntologyRegistryBodyItem } from "#app/shared/api/model";

@Service()
export class CreateConceptApi {
    private readonly api = inject(DefaultService);

    readonly createConcept = async (
        input: PostApiV1OntologyRegistryBodyItem[],
    ) => {
        const response = await this.api.postApiV1OntologyRegistry(input);
        return PostApiV1OntologyRegistry202.parse(response);
    };
}
