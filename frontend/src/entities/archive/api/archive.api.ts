import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import type {
    PostApiV1ArchiveOrderListBody,
    PostApiV1ArchiveQueryBody,
    PostApiV1ArchiveReorderBody,
} from "#app/shared/api/model";

@Service()
export class ArchiveApi {
    private readonly defaultService = inject(DefaultService);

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

    public getOrderList(body: PostApiV1ArchiveOrderListBody) {
        return this.defaultService.postApiV1ArchiveOrderList(body);
    }

    public query(query: PostApiV1ArchiveQueryBody) {
        return this.defaultService.postApiV1ArchiveQuery(query);
    }
}
