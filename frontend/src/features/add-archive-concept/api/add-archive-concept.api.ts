import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import { PostApiV1ArchiveConcept202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1ArchiveConceptBodyItem } from "#app/shared/api/model";

@Service()
export class AddArchiveConceptApi {
    private readonly api = inject(DefaultService);

    readonly addArchiveConcept = async (
        input: PostApiV1ArchiveConceptBodyItem[],
    ) => {
        const response = await this.api.postApiV1ArchiveConcept(input);
        return PostApiV1ArchiveConcept202.parse(response);
    };
}
