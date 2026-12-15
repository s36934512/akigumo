import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";

import { AddArchiveConceptPairApi } from "../api/add-archive-concept-pair.api";

export function injectAddArchiveConceptPairMutation() {
    const api = inject(AddArchiveConceptPairApi);
    return injectMutation(() => ({ mutationFn: api.addArchiveConceptPair }));
}
