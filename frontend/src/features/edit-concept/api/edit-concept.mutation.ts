import { Injectable, inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";
import type { PostApiV1OntologyEditorBody } from "#app/shared/api/model";

import { EditConceptApi } from "./edit-concept.api";

@Injectable()
export class EditConceptMutation {
    private readonly editConceptApi = inject(EditConceptApi);

    readonly edit = injectMutation(() => ({
        mutationFn: (input: PostApiV1OntologyEditorBody) =>
            this.editConceptApi.edit(input),
    }));
}
