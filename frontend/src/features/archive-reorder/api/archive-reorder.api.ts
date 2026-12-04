import { Injectable, inject } from "@angular/core";

import { DefaultService } from "#generated/index";
import type { PostApiV1ArchiveReorderBody } from "#generated/model";

@Injectable()
export class ArchiveReorderApi {
    private readonly api = inject(DefaultService);

    reorder(input: PostApiV1ArchiveReorderBody) {
        return this.api.postApiV1ArchiveReorder(input);
    }
}
