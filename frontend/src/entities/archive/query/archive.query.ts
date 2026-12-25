import { inject, Service } from "@angular/core";
import { queryOptions } from "@tanstack/angular-query";

import { ArchiveApi } from "../api/archive.api";
import {
    archiveCoverQueryKey,
    archiveDetailQueryKey,
    archiveParentsQueryKey,
    archiveReferenceQueryKey,
} from "./archive.key";

@Service()
export class ArchiveQuery {
    private readonly archiveApi = inject(ArchiveApi);

    public detailBatch(archiveIdList: string[]) {
        return queryOptions({
            queryKey: ["archive", "detail-batch", archiveIdList],
            queryFn: () => this.archiveApi.getByIdBatch(archiveIdList),
            staleTime: 0,
            gcTime: 0,
            retry: false,
        });
    }

    public referenceByConcept(conceptId: string, includeEquivalent = false) {
        return queryOptions({
            queryKey: includeEquivalent
                ? [...archiveReferenceQueryKey(conceptId), true]
                : archiveReferenceQueryKey(conceptId),
            queryFn: () =>
                this.archiveApi.getReferenceByConcept(
                    conceptId,
                    includeEquivalent,
                ),
        });
    }

    public cover(archiveId: string, includeCandidates = false) {
        return queryOptions({
            queryKey: archiveCoverQueryKey(archiveId, includeCandidates),
            queryFn: () =>
                this.archiveApi.getCover(archiveId, includeCandidates),
            staleTime: includeCandidates ? 0 : 60_000,
        });
    }

    public detail(archiveId: string, showDeleted = false) {
        return queryOptions({
            queryKey: archiveDetailQueryKey(archiveId, showDeleted),
            queryFn: () => this.archiveApi.getById(archiveId, showDeleted),
        });
    }

    public parents(archiveId: string) {
        return queryOptions({
            queryKey: archiveParentsQueryKey(archiveId),
            queryFn: () => this.archiveApi.getParentList(archiveId),
        });
    }
}
