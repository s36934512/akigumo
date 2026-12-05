import { Injectable, inject } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveAttachBody } from "#app/shared/api/model";

@Injectable()
export class ArchiveAttachApi {
    private readonly api = inject(DefaultService);

    attach(input: PostApiV1ArchiveAttachBody) {
        return this.api.postApiV1ArchiveAttach(input);
    }
}
