import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";

import { CreateConceptApi } from "../api/create-concept.api";

export function injectCreateConceptMutation() {
    const api = inject(CreateConceptApi);
    return injectMutation(() => ({ mutationFn: api.createConcept }));
}
