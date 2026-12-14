import { Injectable, inject } from "@angular/core";
import { DefaultService } from "#app/shared/api";
import { PostApiV1ArchiveConceptRemove202 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1ArchiveConceptRemoveBody } from "#app/shared/api/model";

@Injectable()
export class ArchiveConceptRemoveApi {
    private readonly api = inject(DefaultService);

    remove(input: PostApiV1ArchiveConceptRemoveBody) {
        return this.api
            .postApiV1ArchiveConceptRemove(input)
            .then((response) =>
                PostApiV1ArchiveConceptRemove202.parse(response),
            );
    }
}
