import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";

import { RemoveArchiveConceptApi } from "../api/remove-archive-concept.api";

export function injectRemoveArchiveConceptMutation() {
    const api = inject(RemoveArchiveConceptApi);
    return injectMutation(() => ({ mutationFn: api.removeArchiveConcept }));
}
