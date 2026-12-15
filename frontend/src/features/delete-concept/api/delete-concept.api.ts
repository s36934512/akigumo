import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import { DeleteApiV1Ontology202 } from "#app/shared/api/generated-zod/model";
import type { DeleteApiV1OntologyBody } from "#app/shared/api/model";

@Service()
export class DeleteConceptApi {
    private readonly api = inject(DefaultService);

    readonly deleteConcept = async (input: DeleteApiV1OntologyBody) => {
        const response = await this.api.deleteApiV1Ontology(input);
        return DeleteApiV1Ontology202.parse(response);
    };
}
