import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";

import { DeleteConceptApi } from "../api/delete-concept.api";

export function injectDeleteConceptMutation() {
    const api = inject(DeleteConceptApi);
    return injectMutation(() => ({ mutationFn: api.deleteConcept }));
}
