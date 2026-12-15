import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import { PostApiV1ArchiveConceptRemove202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1ArchiveConceptRemoveBody } from "#app/shared/api/model";

@Service()
export class RemoveArchiveConceptApi {
    private readonly api = inject(DefaultService);

    readonly removeArchiveConcept = async (
        input: PostApiV1ArchiveConceptRemoveBody,
    ) => {
        const response = await this.api.postApiV1ArchiveConceptRemove(input);
        return PostApiV1ArchiveConceptRemove202.parse(response);
    };
}
