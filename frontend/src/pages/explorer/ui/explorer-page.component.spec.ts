import { Component, input, output } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideRouter } from "@angular/router";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { ArchiveSync } from "#app/entities/archive";
import { injectDeleteArchiveMutation } from "#app/features/delete-archive";
import { DefaultService } from "#app/shared/api";
import { SseBrokerService, type SseHandler } from "#app/shared/services/sse-broker.service";
import { ArchiveCollectionComponent } from "#app/widgets/archive-collection";
import { ExplorerPageComponent } from "./explorer-page.component";

@Component({ selector: "widget-archive-collection", template: "" })
class CollectionStub {
    readonly scope = input.required<unknown>();
    readonly archiveClick = output<string>();
    readonly archiveDoubleClick = output<string>();
}

const id = "00000000-0000-4000-8000-000000000001";
const otherId = "00000000-0000-4000-8000-000000000002";
const root = { type: "ROOT" } as const;
const series = { type: "ARCHIVE", archiveId: otherId, name: "Series", archiveType: "SERIES" };
const date = "2026-01-01T00:00:00Z";

async function openExplorerPanel() {
    const handlerMap = new Map<string, SseHandler>();
    const requestParents = vi.fn().mockResolvedValue({ parentList: [root, series] });
    const requestDelete = vi.fn().mockResolvedValue({ workflowId: "pending" });
    const archive = {
        id,
        name: "Book",
        type: "WORK",
        status: "ACTIVE",
        createdAt: date,
        updatedAt: date,
        deletedAt: null as string | null,
        publishedDate: null,
        description: null,
    };
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            provideTanStackQuery(() => client),
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveId: async () => [
                        { archive, currentFileId: null, conceptList: [] },
                    ],
                    postApiV1ArchiveParents: requestParents,
                    deleteApiV1Archive: requestDelete,
                },
            },
            {
                provide: SseBrokerService,
                useValue: {
                    listen: vi.fn(),
                    registerHandler: (_: string, type: string, handler: SseHandler) => {
                        handlerMap.set(type, handler);
                        return () => handlerMap.delete(type);
                    },
                },
            },
        ],
    });
    TestBed.overrideComponent(ExplorerPageComponent, {
        remove: { imports: [ArchiveCollectionComponent] },
        add: { imports: [CollectionStub] },
    });
    TestBed.inject(ArchiveSync);
    const mutation = TestBed.runInInjectionContext(injectDeleteArchiveMutation);
    const fixture = TestBed.createComponent(ExplorerPageComponent);
    fixture.detectChanges();
    fixture.debugElement
        .query(By.directive(CollectionStub))
        .injector.get(CollectionStub)
        .archiveClick.emit(id);
    const host: HTMLElement = fixture.nativeElement;
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelectorAll("nav a")).toHaveLength(2);
    });
    const panel = () => host.querySelector("shared-detail-panel");
    const expectClosed = async () =>
        vi.waitFor(() => {
            fixture.detectChanges();
            expect(panel()).toBeNull();
            expect(document.querySelector("widget-archive-detail-panel")).toBeNull();
        });
    const emitEvent = (type: string, payload: unknown) =>
        handlerMap.get(type)?.(payload, { notifyId: "1", timestamp: 1 });
    const deleteList = (archiveIdList: string[]) =>
        mutation.mutateAsync({ parent: root, archiveIdList });
    return {
        fixture,
        panel,
        archive,
        requestParents,
        requestDelete,
        expectClosed,
        emitEvent,
        deleteList,
    };
}

it("keeps the panel on failure, unrelated deletion and acceptance until graph completion removes ROOT", async () => {
    const { fixture, panel, requestParents, requestDelete, expectClosed, emitEvent, deleteList } =
        await openExplorerPanel();
    requestDelete.mockRejectedValueOnce(new Error("failed"));
    await expect(deleteList([id])).rejects.toThrow("failed");
    fixture.detectChanges();
    expect(panel()).not.toBeNull();
    await deleteList([otherId]);
    await deleteList([id]);
    fixture.detectChanges();
    expect(panel()).not.toBeNull();
    requestParents.mockResolvedValue({ parentList: [series] });
    emitEvent("GRAPH_CHANGED", {});
    await expectClosed();
});

it("closes the overlay after a batch removes the open placement", async () => {
    const { fixture, panel, requestParents, expectClosed, deleteList } = await openExplorerPanel();
    panel()?.querySelector("aside button")?.dispatchEvent(new MouseEvent("click"));
    fixture.detectChanges();
    expect(panel()?.querySelector("aside")).toBeNull();
    requestParents.mockResolvedValue({ parentList: [series] });
    await deleteList([otherId, id]);
    await expectClosed();
});

it("keeps ROOT when another placement disappears and closes on external archive deletion", async () => {
    const { fixture, panel, requestParents, archive, expectClosed, emitEvent } =
        await openExplorerPanel();
    requestParents.mockResolvedValue({ parentList: [root] });
    emitEvent("ARCHIVE_DELETED", { id });
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(panel()?.querySelectorAll("nav a")).toHaveLength(1);
    });
    archive.deletedAt = date;
    emitEvent("ARCHIVE_DELETED", { id });
    await expectClosed();
});
