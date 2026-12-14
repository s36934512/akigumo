import { Injectable, inject } from "@angular/core";
import { DefaultService } from "#app/shared/api";
import { PostApiV1OntologyEditor202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1OntologyEditorBody } from "#app/shared/api/model";

@Injectable()
export class EditConceptApi {
    private readonly api = inject(DefaultService);

    edit(input: PostApiV1OntologyEditorBody) {
        return this.api
            .postApiV1OntologyEditor(input)
            .then((response) => PostApiV1OntologyEditor202.parse(response));
    }
}
