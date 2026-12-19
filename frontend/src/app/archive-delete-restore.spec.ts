import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { MessageService } from "@openng/optimus-ui/api";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { ArchiveQuery } from "#app/entities/archive";
import { DeleteArchiveDialogComponent } from "#app/features/delete-archive";
import { ArchiveTrashPageComponent } from "#app/pages/archive-trash";
import { DefaultService } from "#app/shared/api";
import { ArchiveCollectionComponent } from "#app/widgets/archive-collection";

const archiveId = "11111111-1111-4111-8111-111111111111";
const deletionId = "22222222-2222-4222-8222-222222222222";
const parent = { type: "ROOT" } as const;

function createArchiveServer() {
    let deleted = false;
    const item = {
        archive: {
            id: archiveId,
            name: "Book",
            type: "FILE_CONTAINER",
            status: "ACTIVE",
            createdAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
            publishedDate: null,
            deletedAt: null,
            description: null,
        },
        currentFileId: archiveId,
        conceptList: [],
    };
    const deletion = {
        id: deletionId,
        parent,
        deletedAt: "2026-01-02T00:00:00Z",
        selectedArchiveList: [item],
        affectedArchiveCount: 1,
    };
    return {
        postApiV1ArchiveId: vi.fn(async () => [item]),
        postApiV1ArchiveQuery: vi.fn(async () => ({
            type: "LIST_ARCHIVE",
            data: {
                archiveList: deleted
                    ? []
                    : [
                          {
                              ...item,
                              placement: {
                                  parent,
                                  position: "1",
                                  deletionId: null,
                                  deletedAt: null,
                              },
                          },
                      ],
                pagination: {
                    total: deleted ? 0 : 1,
                    pageSize: 30,
                    nextCursor: null,
                    previousCursor: null,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            },
        })),
        postApiV1ArchiveTrashQuery: vi.fn(async () => ({
            type: "TRASH",
            deletionList: deleted ? [deletion] : [],
            pagination: {
                page: 1,
                pageSize: 30,
                total: deleted ? 1 : 0,
                totalPage: deleted ? 1 : 0,
                hasNextPage: false,
            },
        })),
        deleteApiV1Archive: vi.fn(async () => {
            deleted = true;
        }),
        postApiV1ArchiveRestore: vi.fn(async () => {
            deleted = false;
        }),
    };
}

it("moves a deleted item to trash, keeps failed restore visible and refreshes both views after retry", async () => {
    const api = createArchiveServer();
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });
    const close = vi.fn();
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            provideTanStackQuery(() => client),
            MessageService,
            { provide: DefaultService, useValue: api },
            { provide: DynamicDialogRef, useValue: { close } },
        ],
    });
    // 同時掛載兩個畫面觀察同一個快取。另放一筆未掛載的詳情，以區分失效和立即重抓。
    const detail = TestBed.inject(ArchiveQuery).detail(archiveId);
    await client.fetchQuery(detail);
    client.setQueryData(["statistics"], "unchanged");
    const collection = TestBed.createComponent(ArchiveCollectionComponent);
    collection.componentRef.setInput("scope", parent);
    const trash = TestBed.createComponent(ArchiveTrashPageComponent);
    const listHost: HTMLElement = collection.nativeElement;
    const trashHost: HTMLElement = trash.nativeElement;
    const checkViews = (assertion: () => void) =>
        vi.waitFor(() => {
            collection.detectChanges();
            trash.detectChanges();
            assertion();
        });
    await checkViews(() => {
        expect(listHost.querySelector("article img")?.getAttribute("alt")).toBe(
            "Book",
        );
        expect(trashHost.textContent).toContain("回收桶是空的");
    });

    const dialog = TestBed.createComponent(DeleteArchiveDialogComponent);
    dialog.componentRef.setInput("parent", parent);
    dialog.componentRef.setInput("archiveIdList", [archiveId]);
    dialog.detectChanges();
    const dialogHost: HTMLElement = dialog.nativeElement;
    dialogHost
        .querySelector<HTMLButtonElement>("footer button:last-child")
        ?.click();
    await checkViews(() => {
        expect(close).toHaveBeenCalledExactlyOnceWith({ deleted: true });
        expect(listHost.textContent).toContain("目前沒有 Archive");
        expect(trashHost.querySelector("article")?.textContent).toContain(
            "Book",
        );
    });
    expect(api.deleteApiV1Archive).toHaveBeenCalledExactlyOnceWith({
        parent,
        archiveIdList: [archiveId],
    });
    expect(client.getQueryState(detail.queryKey)?.isInvalidated).toBe(true);
    expect(api.postApiV1ArchiveId).toHaveBeenCalledOnce();
    dialog.destroy();

    api.postApiV1ArchiveRestore.mockRejectedValueOnce(new Error("offline"));
    trashHost.querySelector("article")?.click();
    trash.detectChanges();
    const panel = "widget-archive-deletion-detail-panel";
    const restore = trashHost.querySelector<HTMLButtonElement>(
        `${panel} footer button:last-child`,
    );
    if (!restore) throw new Error("Missing restore action");
    expect(trashHost.querySelector(panel)?.textContent).toContain(deletionId);
    restore.click();
    await checkViews(() => {
        expect(api.postApiV1ArchiveRestore).toHaveBeenCalledExactlyOnceWith([
            { deletionId },
        ]);
        expect(client.isMutating()).toBe(0);
        expect(restore.disabled).toBe(false);
        expect(trashHost.querySelector(panel)).not.toBeNull();
    });
    expect(api.postApiV1ArchiveTrashQuery).toHaveBeenCalledTimes(2);
    expect(api.postApiV1ArchiveQuery).toHaveBeenCalledTimes(2);

    restore.click();
    await checkViews(() => {
        expect(trashHost.querySelector(panel)).toBeNull();
        expect(trashHost.textContent).toContain("回收桶是空的");
        expect(listHost.querySelector("article img")?.getAttribute("alt")).toBe(
            "Book",
        );
    });
    expect(api.postApiV1ArchiveRestore).toHaveBeenCalledTimes(2);
    expect(api.postApiV1ArchiveTrashQuery).toHaveBeenCalledTimes(3);
    expect(api.postApiV1ArchiveQuery).toHaveBeenCalledTimes(3);
    expect(client.getQueryState(["statistics"])?.isInvalidated).toBe(false);
});
