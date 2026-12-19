import { OverlayContainer } from "@angular/cdk/overlay";
import { Component, inject, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { archiveQueryKey } from "#app/entities/archive";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveQueryBody } from "#app/shared/api/model";
import { SelectionStore } from "#app/shared/model/selection-store";
import { ArchiveCollectionComponent } from "#app/widgets/archive-collection";

const firstId = "00000000-0000-4000-8000-000000000001";
const secondId = "00000000-0000-4000-8000-000000000002";
const thirdId = "00000000-0000-4000-8000-000000000003";
const replacementId = "00000000-0000-4000-8000-000000000004";
const parentId = "00000000-0000-4000-8000-000000000005";

function createItem(id: string, fileId: string | null = id) {
    return {
        archive: {
            id,
            name: `Book ${id}`,
            type: fileId ? "FILE_CONTAINER" : "COLLECTION",
            status: "ACTIVE",
            description: null,
            publishedDate: null,
            deletedAt: null,
            createdAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
        },
        currentFileId: fileId,
        placement: {
            parent: fileId
                ? { type: "ARCHIVE", archiveId: parentId }
                : { type: "ROOT" },
            position: "1",
            deletionId: null,
            deletedAt: null,
        },
    };
}

function createPage(
    archiveList: ReturnType<typeof createItem>[],
    nextCursor: string | null = null,
    previousCursor: string | null = null,
) {
    return {
        type: "LIST_ARCHIVE",
        data: {
            archiveList,
            pagination: {
                total: nextCursor || previousCursor ? 3 : archiveList.length,
                pageSize: archiveList.length || 1,
                nextCursor,
                previousCursor,
                hasNextPage: nextCursor !== null,
                hasPreviousPage: previousCursor !== null,
            },
        },
    };
}

// 清單的多選狀態由使用端持有。用測試宿主接線，避免把額外的選取規則加到正式頁面。
@Component({
    imports: [ArchiveCollectionComponent],
    providers: [SelectionStore],
    template: `
        <widget-archive-collection [scope]="{ type: 'ROOT' }"
            [selectionMode]="selecting()" [selectedIdSet]="store.selectedIdSet()"
            (archiveClick)="store.toggleSelect($event)"
            (archiveDoubleClick)="navigate($event)" (archiveMiddleClick)="middle($event)" />
    `,
})
class BrowserHost {
    readonly store = inject(SelectionStore);
    readonly selecting = signal(false);
    readonly navigate = vi.fn();
    readonly middle = vi.fn();
}

function renderBrowser(
    respond: (body: PostApiV1ArchiveQueryBody) => ReturnType<typeof createPage>,
) {
    const request = vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    );
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => client),
            {
                provide: DefaultService,
                useValue: { postApiV1ArchiveQuery: request },
            },
        ],
    });
    const fixture = TestBed.createComponent(BrowserHost);
    const host: HTMLElement = fixture.nativeElement;
    const overlay = TestBed.inject(OverlayContainer).getContainerElement();
    const refresh = async () => {
        await client.invalidateQueries({ queryKey: archiveQueryKey });
        fixture.detectChanges();
    };
    const check = (assertion: () => void) =>
        vi.waitFor(() => {
            fixture.detectChanges();
            assertion();
        });
    return { fixture, host, overlay, request, refresh, check };
}

it("syncs a live preview with the cover, preserves the selected archive across reorder and falls back after removal", async () => {
    let fileList = [
        createItem(firstId),
        createItem(secondId),
        createItem(thirdId),
    ];
    const { fixture, host, overlay, request, refresh, check } = renderBrowser(
        ({ query }) => {
            if (query.scope.type === "ROOT")
                return createPage([createItem(parentId, null)]);
            if (query.pageSize === 1) return createPage(fileList.slice(0, 1));
            // 兩頁邊界刻意重疊。預載完成後仍要等使用者滾動才切換，目前項目應以 ID 定位。
            if (query.cursor === "next")
                return createPage(fileList.slice(1), null, "previous");
            return createPage(
                fileList.slice(0, 2),
                fileList.length > 2 ? "next" : null,
            );
        },
    );
    const cover = () => host.querySelector("article img")?.getAttribute("src");
    const preview = () =>
        overlay
            .querySelector("entity-archive-preview img")
            ?.getAttribute("src");
    await check(() => expect(cover()).toBe(`/api/v1/raw/${firstId}`));
    const article = host.querySelector("article");
    if (!article) throw new Error("Missing archive card");
    expect(request).toHaveBeenCalledTimes(2);

    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    try {
        article.dispatchEvent(new MouseEvent("mouseenter"));
        vi.advanceTimersByTime(800);
        fixture.detectChanges();
    } finally {
        vi.useRealTimers();
    }
    await check(() => {
        expect(preview()).toBe(`/api/v1/raw/${firstId}`);
        expect(request).toHaveBeenCalledTimes(4);
    });
    const wheel = async (deltaY: number, id: string) => {
        const event = new WheelEvent("wheel", { deltaY, cancelable: true });
        article.dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
        await check(() => expect(preview()).toBe(`/api/v1/raw/${id}`));
    };
    await wheel(1, secondId);
    await wheel(1, thirdId);
    await wheel(-1, secondId);
    await wheel(1, thirdId);
    expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
        null,
        null,
        null,
        "next",
    ]);
    expect(cover()).toBe(`/api/v1/raw/${firstId}`);

    // 同一筆子 Archive 換檔且從第二頁移到第一頁，舊索引已無效。
    fileList = [
        createItem(secondId),
        createItem(thirdId, replacementId),
        createItem(firstId),
    ];
    await refresh();
    await check(() => {
        expect(cover()).toBe(`/api/v1/raw/${secondId}`);
        expect(preview()).toBe(`/api/v1/raw/${replacementId}`);
        expect(overlay.textContent).toContain(`Book ${thirdId}`);
    });
    fileList = [createItem(firstId), createItem(secondId)];
    await refresh();
    await check(() => {
        expect(cover()).toBe(`/api/v1/raw/${firstId}`);
        expect(preview()).toBe(cover());
    });
    fixture.destroy();
    expect(overlay.querySelector("entity-archive-preview")).toBeNull();
});

it("tracks multi-selection by id through list refresh and blocks double and middle clicks while selecting", async () => {
    let itemList = [
        createItem(firstId),
        createItem(secondId),
        createItem(thirdId),
    ];
    const { fixture, host, check, refresh } = renderBrowser(() =>
        createPage(itemList),
    );
    const { selecting, store, navigate, middle } = fixture.componentInstance;
    selecting.set(true);
    const cards = () => Array.from(host.querySelectorAll("article"));
    const selected = () =>
        cards().map((card) => !!card.querySelector('[aria-label="已選取"]'));
    await check(() => expect(cards()).toHaveLength(3));
    cards()[0].click();
    cards()[2].click();
    fixture.detectChanges();
    expect(store.selectedIdList()).toEqual([firstId, thirdId]);
    expect(selected()).toEqual([true, false, true]);

    itemList = [
        createItem(secondId),
        createItem(thirdId, replacementId),
        createItem(firstId),
    ];
    await refresh();
    await check(() => expect(selected()).toEqual([false, true, true]));
    const open = () => {
        cards()[1].dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        cards()[1].dispatchEvent(
            new MouseEvent("auxclick", { bubbles: true, button: 1 }),
        );
    };
    open();
    expect(navigate).not.toHaveBeenCalled();
    expect(middle).not.toHaveBeenCalled();

    cards()[2].click();
    expect(store.singleSelectedId()).toBe(thirdId);
    store.clearSelection();
    selecting.set(false);
    fixture.detectChanges();
    expect(selected()).toEqual([false, false, false]);
    open();
    expect(navigate).toHaveBeenCalledExactlyOnceWith(thirdId);
    expect(middle).toHaveBeenCalledExactlyOnceWith(thirdId);
});
