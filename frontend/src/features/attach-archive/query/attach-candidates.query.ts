import { inject, Service } from "@angular/core";
import { queryOptions } from "@tanstack/angular-query";
import { archiveQueryKey } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import { PostApiV1ArchiveAttachCandidates200 } from "#app/shared/api/generated-zod/model";
import type { PostApiV1ArchiveAttachCandidatesBody } from "#app/shared/api/model";

@Service()
export class AttachCandidatesQuery {
    private readonly api = inject(DefaultService);

    candidates(input: PostApiV1ArchiveAttachCandidatesBody) {
        return queryOptions({
            queryKey: [...archiveQueryKey, "attach-candidates", input],
            queryFn: async () =>
                PostApiV1ArchiveAttachCandidates200.parse(
                    await this.api.postApiV1ArchiveAttachCandidates(input),
                ),
            retry: false,
            gcTime: 0,
        });
    }
}
