import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";

import { EditConceptApi } from "../api/edit-concept.api";

export function injectEditConceptMutation() {
    const api = inject(EditConceptApi);
    return injectMutation(() => ({ mutationFn: api.editConcept }));
}
