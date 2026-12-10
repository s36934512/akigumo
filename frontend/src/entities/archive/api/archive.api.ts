import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import {
    GetApiV1ArchiveReferenceConceptId200Item,
    GetApiV1ArchiveTrash200,
    GetApiV1IdArchiveId200,
    PostApiV1ArchiveOrderList200,
    PostApiV1ArchiveQuery200,
} from "#app/shared/api/generated-zod/model";
import type {
    PostApiV1ArchiveOrderListBody,
    PostApiV1ArchiveQueryBody,
} from "#app/shared/api/model";

@Service()
export class ArchiveApi {
    private readonly defaultService = inject(DefaultService);

    public async getReferenceByConcept(conceptId: string) {
        const response =
            await this.defaultService.getApiV1ArchiveReferenceConceptId(
                conceptId,
            );

        return GetApiV1ArchiveReferenceConceptId200Item.array().parse(response);
    }

    public async getById(archiveId: string) {
        const response =
            await this.defaultService.getApiV1IdArchiveId(archiveId);

        return GetApiV1IdArchiveId200.parse(response);
    }

    public async getTrash(parentId?: string) {
        const response = await this.defaultService.getApiV1ArchiveTrash({
            parentId,
        });

        return GetApiV1ArchiveTrash200.parse(response);
    }

    public async getOrderList(body: PostApiV1ArchiveOrderListBody) {
        const response =
            await this.defaultService.postApiV1ArchiveOrderList(body);

        return PostApiV1ArchiveOrderList200.parse(response);
    }

    public async query(query: PostApiV1ArchiveQueryBody) {
        const response = await this.defaultService.postApiV1ArchiveQuery(query);

        return PostApiV1ArchiveQuery200.parse(response);
    }
}
