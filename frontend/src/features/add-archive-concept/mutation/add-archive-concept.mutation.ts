import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";

import { AddArchiveConceptApi } from "../api/add-archive-concept.api";

export function injectAddArchiveConceptMutation() {
    const api = inject(AddArchiveConceptApi);
    return injectMutation(() => ({ mutationFn: api.addArchiveConcept }));
}
