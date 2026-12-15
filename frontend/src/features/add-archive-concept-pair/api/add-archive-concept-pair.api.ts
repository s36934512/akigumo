import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import { PostApiV1ArchiveConceptPair202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1ArchiveConceptPairBodyItem } from "#app/shared/api/model";

@Service()
export class AddArchiveConceptPairApi {
    private readonly api = inject(DefaultService);

    readonly addArchiveConceptPair = async (
        input: PostApiV1ArchiveConceptPairBodyItem[],
    ) => {
        const response = await this.api.postApiV1ArchiveConceptPair(input);
        return PostApiV1ArchiveConceptPair202.parse(response);
    };
}
