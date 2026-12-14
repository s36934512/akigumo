import { Injectable, inject } from "@angular/core";
import { DefaultService } from "#app/shared/api";
import { PostApiV1ArchiveConceptPair202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1ArchiveConceptPairBodyItem } from "#app/shared/api/model";

@Injectable()
export class ArchiveConceptPairApi {
    private readonly api = inject(DefaultService);

    add(input: PostApiV1ArchiveConceptPairBodyItem[]) {
        return this.api
            .postApiV1ArchiveConceptPair(input)
            .then((response) => PostApiV1ArchiveConceptPair202.parse(response));
    }
}
