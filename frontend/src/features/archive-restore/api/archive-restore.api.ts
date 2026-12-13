import { Injectable, inject } from "@angular/core";

import type { PostApiV1ArchiveRestoreBody } from "#app/shared/api/generated-zod/model";
import { DefaultService } from "#generated/index";

@Injectable()
export class ArchiveRestoreApi {
    private readonly api = inject(DefaultService);

    restore(input: PostApiV1ArchiveRestoreBody) {
        return this.api.postApiV1ArchiveRestore(input);
    }
}
