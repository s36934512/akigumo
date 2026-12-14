import { inject, Service } from "@angular/core";
import { queryOptions } from "@tanstack/angular-query";

import { ArchiveApi } from "../api/archive.api";
import { archiveDetailQueryKey, archiveReferenceQueryKey } from "./archive.key";

@Service()
export class ArchiveQuery {
    private readonly archiveApi = inject(ArchiveApi);

    public referenceByConcept(conceptId: string) {
        return queryOptions({
            queryKey: archiveReferenceQueryKey(conceptId),
            queryFn: () => this.archiveApi.getReferenceByConcept(conceptId),
        });
    }

    public detail(archiveId: string) {
        return queryOptions({
            queryKey: archiveDetailQueryKey(archiveId),
            queryFn: () => this.archiveApi.getById(archiveId),
        });
    }
}
