import { TestBed } from "@angular/core/testing";
import {
    InfiniteQueryObserver,
    provideTanStackQuery,
    QueryClient,
} from "@tanstack/angular-query";
import { vi } from "vitest";

import { ArchiveCollectionQuery } from "#app/entities/archive";
import { injectAttachArchiveMutation } from "#app/features/attach-archive";
import { injectCreateArchiveMutation } from "#app/features/create-archive";
import { injectDeleteArchiveMutation } from "#app/features/delete-archive";
import { injectReorderArchiveMutation } from "#app/features/reorder-archive";
import { injectRestoreArchiveMutation } from "#app/features/restore-archive";
import { DefaultService } from "#app/shared/api";

it("refreshes the active collection after create, delete, restore, reorder and attach", async () => {
    const client = new QueryClient();
    const request = vi.fn().mockResolvedValue({
        type: "LIST_ARCHIVE",
        data: {
            archiveList: [],
            pagination: {
                total: 0,
                pageSize: 30,
                nextCursor: null,
                previousCursor: null,
                hasPreviousPage: false,
                hasNextPage: false,
            },
        },
    });
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => client),
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveQuery: request,
                    postApiV1ArchiveAttach: vi.fn().mockResolvedValue({}),
                    postApiV1ArchiveCreate: vi.fn().mockResolvedValue({}),
                    deleteApiV1Archive: vi.fn().mockResolvedValue({}),
                    postApiV1ArchiveRestore: vi.fn().mockResolvedValue({}),
                    postApiV1ArchiveReorder: vi.fn().mockResolvedValue({}),
                },
            },
        ],
    });
    const observer = new InfiniteQueryObserver(
        client,
        TestBed.inject(ArchiveCollectionQuery).infiniteCollection(
            { scope: { type: "ROOT" } },
            1,
        ),
    );
    const unsubscribe = observer.subscribe(() => {});
    const archiveId = "11111111-1111-4111-8111-111111111111";
    try {
        await observer.refetch();
        expect(request).toHaveBeenCalledTimes(1);
        await TestBed.runInInjectionContext(
            injectCreateArchiveMutation,
        ).mutateAsync({
            type: "WORK",
            name: "A",
        });
        expect(request).toHaveBeenCalledTimes(2);
        await TestBed.runInInjectionContext(
            injectDeleteArchiveMutation,
        ).mutateAsync({
            parent: { type: "ROOT" },
            archiveIdList: [archiveId],
        });
        expect(request).toHaveBeenCalledTimes(3);
        await TestBed.runInInjectionContext(
            injectRestoreArchiveMutation,
        ).mutateAsync([{ deletionId: "22222222-2222-4222-8222-222222222222" }]);
        expect(request).toHaveBeenCalledTimes(4);
        await TestBed.runInInjectionContext(
            injectReorderArchiveMutation,
        ).mutateAsync({
            parent: { type: "ROOT" },
            orderedArchiveIdList: [archiveId],
        });
        expect(request).toHaveBeenCalledTimes(5);
        await TestBed.runInInjectionContext(
            injectAttachArchiveMutation,
        ).mutateAsync({
            parent: { type: "ROOT" },
            childArchiveIdList: [archiveId],
        });
        expect(request).toHaveBeenCalledTimes(6);
    } finally {
        unsubscribe();
    }
});
