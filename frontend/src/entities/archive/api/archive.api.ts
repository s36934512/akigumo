import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";

@Service()
export class ArchiveApi {
    private readonly defaultService = inject(DefaultService);

    public getList(page = 1, pageSize = 100) {
        return this.defaultService.postApiV1ArchiveQuery({
            scope: { type: "ROOT" },
            page,
            pageSize,
            include: {
                currentFile: true,
                conceptList: true,
            },
        });
    }

    public getChildren(archiveId: string, page = 1, pageSize = 100) {
        return this.defaultService.postApiV1ArchiveQuery({
            scope: {
                type: "PARENT",
                parentId: archiveId,
            },
            page,
            pageSize,
            include: {
                currentFile: true,
                conceptList: true,
            },
        });
    }

    public getReferenceByConcept(conceptId: string) {
        return this.defaultService.getApiV1ArchiveReferenceConceptId(conceptId);
    }

    public getById(archiveId: string) {
        return this.defaultService.getApiV1IdArchiveId(archiveId);
    }

    public getTrash(parentId?: string) {
        return this.defaultService.getApiV1ArchiveTrash({
            parentId,
        });
    }
}
