import { TestBed } from "@angular/core/testing";
import {
    InfiniteQueryObserver,
    provideTanStackQuery,
    QueryClient,
    QueryObserver,
} from "@tanstack/angular-query";
import { vi } from "vitest";

import {
    ArchiveCollectionQuery,
    ArchiveQuery,
    ArchiveSync,
} from "#app/entities/archive";
import { injectAttachArchiveMutation } from "#app/features/attach-archive";
import { injectCreateArchiveMutation } from "#app/features/create-archive";
import { injectDeleteArchiveMutation } from "#app/features/delete-archive";
import { injectReorderArchiveMutation } from "#app/features/reorder-archive";
import { injectRestoreArchiveMutation } from "#app/features/restore-archive";
import { DefaultService } from "#app/shared/api";
import {
    SseBrokerService,
    type SseHandler,
} from "#app/shared/services/sse-broker.service";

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
                    postApiV1ArchiveAttach: vi.fn().mockResolvedValue({workflowId:"attach"}),
                    getApiV1ArchiveAttachWorkflowId: vi.fn().mockResolvedValue({ status:"SUCCESS" }),
                    postApiV1ArchiveCreate: vi.fn().mockResolvedValue({}),
                    deleteApiV1Archive: vi.fn().mockResolvedValue({}),
                    postApiV1ArchiveRestore: vi.fn().mockResolvedValue({}),
                    postApiV1ArchiveReorder: vi.fn().mockResolvedValue({ workflowId: "order" }),
                    getApiV1ArchiveReorderWorkflowId: vi.fn().mockResolvedValue({ status: "SUCCESS" }),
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
            parentList: [{ type: "ROOT" }],
            childArchiveIdList: [archiveId],
        });
        expect(request).toHaveBeenCalledTimes(6);
    } finally {
        unsubscribe();
    }
});

it("refreshes active parents after attach, graph completion, delete and restore", async () => {
    const archiveId = "11111111-1111-4111-8111-111111111111";
    const parent = {
        type: "ARCHIVE",
        archiveId: "22222222-2222-4222-8222-222222222222",
    } as const;
    const series = { ...parent, name: "Series", archiveType: "SERIES" };
    const root = { type: "ROOT" };
    const request = vi.fn().mockResolvedValue({ parentList: [root] });
    const client = new QueryClient({
        defaultOptions: { queries: { staleTime: Infinity } },
    });
    const handlerMap = new Map<string, SseHandler>();
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => client),
            {
                provide: SseBrokerService,
                useValue: {
                    listen: vi.fn(),
                    registerHandler: (
                        _: string,
                        type: string,
                        handler: SseHandler,
                    ) => {
                        handlerMap.set(type, handler);
                        return () => handlerMap.delete(type);
                    },
                },
            },
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveParents: request,
                    postApiV1ArchiveAttach: vi.fn().mockResolvedValue({workflowId:"attach"}),
                    getApiV1ArchiveAttachWorkflowId: vi.fn().mockResolvedValue({ status:"SUCCESS" }),
                    deleteApiV1Archive: vi.fn().mockResolvedValue({}),
                    postApiV1ArchiveRestore: vi.fn().mockResolvedValue({}),
                },
            },
        ],
    });
    TestBed.inject(ArchiveSync);
    const query = TestBed.inject(ArchiveQuery).parents(archiveId);
    expect(query.queryKey).toEqual(["archive", "parents", archiveId]);
    const observer = new QueryObserver(client, query);
    const unsubscribe = observer.subscribe(() => {});
    const readParentList = () => observer.getCurrentResult().data;
    try {
        await vi.waitFor(() => expect(readParentList()).toEqual([root]));
        // The workflow can be accepted before Neo4j contains the new relationship.
        await TestBed.runInInjectionContext(
            injectAttachArchiveMutation,
        ).mutateAsync({
            parentList: [parent],
            childArchiveIdList: [archiveId],
        });
        expect(request).toHaveBeenCalledTimes(2);
        expect(readParentList()).toEqual([root]);

        request.mockResolvedValue({ parentList: [root, series] });
        handlerMap.get("GRAPH_CHANGED")?.({}, { notifyId: "1", timestamp: 1 });
        await vi.waitFor(() =>
            expect(readParentList()).toEqual([root, series]),
        );

        request.mockResolvedValue({ parentList: [root] });
        await TestBed.runInInjectionContext(
            injectDeleteArchiveMutation,
        ).mutateAsync({
            parent,
            archiveIdList: [archiveId],
        });
        expect(readParentList()).toEqual([root]);

        request.mockResolvedValue({ parentList: [root, series] });
        await TestBed.runInInjectionContext(
            injectRestoreArchiveMutation,
        ).mutateAsync([{ deletionId: "33333333-3333-4333-8333-333333333333" }]);
        await vi.waitFor(() =>
            expect(readParentList()).toEqual([root, series]),
        );
        expect(request).toHaveBeenCalledTimes(5);
    } finally {
        unsubscribe();
        client.clear();
    }
});
