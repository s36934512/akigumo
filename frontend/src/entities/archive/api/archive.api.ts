import { HttpErrorResponse } from "@angular/common/http";
import { inject, Service } from "@angular/core";

import { DefaultService } from "#app/shared/api";
import {
    PostApiV1ArchiveCover200,
    PostApiV1ArchiveId200Item,
    PostApiV1ArchiveOrderList200,
    PostApiV1ArchiveParents200,
    PostApiV1ArchiveQuery200,
    PostApiV1ArchiveReference200Item,
    PostApiV1ArchiveTrashQuery200,
} from "#app/shared/api/generated-zod/model";
import type {
    PostApiV1ArchiveOrderListBody,
    PostApiV1ArchiveQueryBodyQuery,
    PostApiV1ArchiveTrashQueryBody,
} from "#app/shared/api/model";

export type ArchiveCollectionFilter = Omit<
    PostApiV1ArchiveQueryBodyQuery,
    "type" | "cursor"
>;
export type ArchiveScope = ArchiveCollectionFilter["scope"];

export class ArchiveCursorError extends Error {}

@Service()
export class ArchiveApi {
    private readonly defaultService = inject(DefaultService);

    public async getCover(archiveId: string, includeCandidates: boolean) {
        const result = await this.defaultService.postApiV1ArchiveCover({
            archiveId,
            includeCandidates,
        });
        return PostApiV1ArchiveCover200.parse(result);
    }

    public async getReferenceByConcept(
        conceptId: string,
        includeEquivalent = false,
    ) {
        const response = await this.defaultService.postApiV1ArchiveReference({
            conceptId,
            ...(includeEquivalent ? { includeEquivalent } : {}),
        });

        return PostApiV1ArchiveReference200Item.array().parse(response);
    }

    public async getById(archiveId: string, showDeleted = false) {
        const response = await this.defaultService.postApiV1ArchiveId({
            archiveId,
            ...(showDeleted ? { showDeleted } : {}),
        });

        return PostApiV1ArchiveId200Item.parse(response[0]);
    }

    public async getParentList(archiveId: string) {
        const response = await this.defaultService.postApiV1ArchiveParents({
            archiveId,
        });

        return PostApiV1ArchiveParents200.parse(response).parentList;
    }

    public async getByIdBatch(archiveIdList: string[]) {
        const response = await this.defaultService.postApiV1ArchiveIdBatch(
            archiveIdList.map((id) => ({
                archiveId: id,
            })),
        );

        return PostApiV1ArchiveId200Item.array().parse(response);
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

    public async query(
        filter: ArchiveCollectionFilter,
        cursor: string | null = null,
    ) {
        try {
            const response = await this.defaultService.postApiV1ArchiveQuery({
                query: { ...filter, type: "LIST_ARCHIVE", cursor },
            });
            return PostApiV1ArchiveQuery200.parse(response).data;
        } catch (error) {
            if (
                cursor !== null &&
                error instanceof HttpErrorResponse &&
                ((error.status === 409 && error.error === "CURSOR_STALE") ||
                    (error.status === 400 && error.error === "INVALID_CURSOR"))
            ) {
                throw new ArchiveCursorError(error.error, { cause: error });
            }
            throw error;
        }
    }
}
