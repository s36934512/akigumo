import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import {
    PostApiV1ArchiveOrderList200,
    PostApiV1ArchiveQuery200,
    PostApiV1ArchiveReference200Item,
    PostApiV1ArchiveTrashQuery200,
    PostApiV1Id200,
} from "#app/shared/api/generated-zod/model";
import type {
    PostApiV1ArchiveOrderListBody,
    PostApiV1ArchiveQueryBody,
    PostApiV1ArchiveTrashQueryBody,
} from "#app/shared/api/model";

@Service()
export class ArchiveApi {
    private readonly defaultService = inject(DefaultService);

    public async getReferenceByConcept(conceptId: string) {
        const response = await this.defaultService.postApiV1ArchiveReference({
            conceptId,
        });

        return PostApiV1ArchiveReference200Item.array().parse(response);
    }

    public async getById(archiveId: string) {
        const response = await this.defaultService.postApiV1Id({ archiveId });

        return PostApiV1Id200.parse(response);
    }

    public async getTrash(query: PostApiV1ArchiveTrashQueryBody) {
        const response =
            await this.defaultService.postApiV1ArchiveTrashQuery(query);

        return PostApiV1ArchiveTrashQuery200.parse(response);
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
