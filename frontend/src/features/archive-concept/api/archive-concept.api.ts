import { Injectable, inject } from "@angular/core";
import { DefaultService } from "#app/shared/api";
import { PostApiV1ArchiveConcept202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1ArchiveConceptBodyItem } from "#app/shared/api/model";

@Injectable()
export class ArchiveConceptApi {
    private readonly api = inject(DefaultService);

    add(input: PostApiV1ArchiveConceptBodyItem[]) {
        return this.api
            .postApiV1ArchiveConcept(input)
            .then((response) => PostApiV1ArchiveConcept202.parse(response));
    }
}
