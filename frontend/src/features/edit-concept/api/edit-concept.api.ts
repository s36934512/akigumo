import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import { PostApiV1OntologyEditor202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1OntologyEditorBody } from "#app/shared/api/model";

@Service()
export class EditConceptApi {
    private readonly api = inject(DefaultService);

    readonly editConcept = async (input: PostApiV1OntologyEditorBody) => {
        const response = await this.api.postApiV1OntologyEditor(input);
        return PostApiV1OntologyEditor202.parse(response);
    };
}
