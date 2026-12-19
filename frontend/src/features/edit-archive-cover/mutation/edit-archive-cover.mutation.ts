import { inject } from "@angular/core";
import { injectMutation } from "@tanstack/angular-query";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveCoverUpdateBody } from "#app/shared/api/model";

export function injectEditArchiveCoverMutation() {
    const api = inject(DefaultService);
    // 202 only queues the write. ArchiveSync invalidates covers on GRAPH_CHANGED.
    return injectMutation(() => ({
        mutationFn: (body: PostApiV1ArchiveCoverUpdateBody) =>
            api.postApiV1ArchiveCoverUpdate(body),
    }));
}
