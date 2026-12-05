import { Injectable, inject } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveCreateBody } from "#app/shared/api/model";

@Injectable()
export class CreateArchiveApi {
    private readonly api = inject(DefaultService);

    create(input: PostApiV1ArchiveCreateBody) {
        return this.api.postApiV1ArchiveCreate(input);
    }
}
