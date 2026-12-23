import { OverlayContainer } from "@angular/cdk/overlay";
import { Component, inject, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { archiveQueryKey } from "#app/entities/archive";
import { SortArchiveComponent } from "#app/features/sort-archive";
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
    coverItem = () => createItem(firstId),
) {
    const request = vi.fn(async (body: PostApiV1ArchiveQueryBody) =>
        respond(body),
    );
    const getCover = vi.fn(async () => {
        const { archive, currentFileId } = coverItem();
        return {
            custom: false,
            coverList: [
                {
                    containerId: archive.id,
                    fileId: currentFileId,
                    name: archive.name,
                },
            ],
        };
    });
    const client = new QueryClient({
        defaultOptions: { queries: { retry: false } },
    });
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => client),
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveQuery: request,
                    postApiV1ArchiveCover: getCover,
                },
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
    return { fixture, host, overlay, request, getCover, refresh, check };
}

it("syncs a live preview with the cover, preserves the selected archive across reorder and falls back after removal", async () => {
    let fileList = [
        createItem(firstId),
        createItem(secondId),
        createItem(thirdId),
    ];
    const { fixture, host, overlay, request, getCover, refresh, check } =
        renderBrowser(
            ({ query }) => {
                if (query.scope.type === "ROOT")
                    return createPage([createItem(parentId, null)]);
                // 兩頁邊界刻意重疊。預載完成後仍要等使用者滾動才切換，目前項目應以 ID 定位。
                if (query.cursor === "next")
                    return createPage(fileList.slice(1), null, "previous");
                return createPage(
                    fileList.slice(0, 2),
                    fileList.length > 2 ? "next" : null,
                );
            },
            () => fileList[0],
        );
    const cover = () => host.querySelector("article img")?.getAttribute("src");
    const preview = () =>
        overlay
            .querySelector("entity-archive-preview img")
            ?.getAttribute("src");
    await check(() => expect(cover()).toBe(`/api/v1/raw/${firstId}`));
    const article = host.querySelector("article");
    if (!article) throw new Error("Missing archive card");
    expect(request).toHaveBeenCalledTimes(1);
    expect(getCover).toHaveBeenCalledTimes(1);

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
        expect(request).toHaveBeenCalledTimes(3);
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

it("keeps the grid image-only and releases players on overlay navigation and close", async () => {
    function createMediaItem(
        id: string,
        mimeType: string,
        extensionCode: string,
    ) {
        return {
            ...createItem(id),
            currentFileFormat: { mimeType, extensionCode },
        };
    }
    const fileList = [
        createMediaItem(firstId, "image/webp", "webp"),
        createMediaItem(secondId, "video/mp4", "mp4"),
        createMediaItem(thirdId, "video/webm", "webm"),
        createMediaItem(replacementId, "application/pdf", "pdf"),
        createMediaItem(parentId, "model/gltf-binary", "glb"),
    ];
    const playType = vi
        .spyOn(HTMLMediaElement.prototype, "canPlayType")
        .mockReturnValue("probably");
    const pause = vi
        .spyOn(HTMLMediaElement.prototype, "pause")
        .mockImplementation(() => {});
    const load = vi
        .spyOn(HTMLMediaElement.prototype, "load")
        .mockImplementation(() => {});
    const { fixture, host, overlay, check } = renderBrowser(() =>
        createPage(fileList),
    );
    const video = () => overlay.querySelector("video");
    try {
        await check(() =>
            expect(host.querySelectorAll("article")).toHaveLength(
                fileList.length,
            ),
        );
        expect(host.querySelectorAll("article img")).toHaveLength(1);
        expect(host.querySelector("video, model-viewer")).toBeNull();
        expect(playType).not.toHaveBeenCalled();
        const article = host.querySelector("article");
        if (!article) throw new Error("Missing archive card");
        const hover = (name: string, delay: number) => {
            vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
            article.dispatchEvent(new MouseEvent(name));
            vi.advanceTimersByTime(delay);
            vi.useRealTimers();
            fixture.detectChanges();
        };
        const move = (deltaY: number) => {
            const event = new WheelEvent("wheel", { deltaY, cancelable: true });
            article.dispatchEvent(event);
            return event.defaultPrevented;
        };
        hover("mouseenter", 800);
        await check(() => expect(overlay.querySelector("img")).toBeTruthy());
        // The first image renders before the sibling window is available.
        await check(() => expect(move(1)).toBe(true));
        await check(() =>
            expect(video()?.getAttribute("src")).toBe(
                `/api/v1/raw/${secondId}`,
            ),
        );
        const firstVideo = video();
        if (!firstVideo) throw new Error("Missing MP4 player");
        firstVideo.click();
        expect(fixture.componentInstance.store.selectedIdSet().size).toBe(0);
        move(1);
        await check(() =>
            expect(video()?.getAttribute("src")).toBe(`/api/v1/raw/${thirdId}`),
        );
        expect(firstVideo.hasAttribute("src")).toBe(false);
        expect(pause).toHaveBeenCalledOnce();
        expect(load).toHaveBeenCalledOnce();
        move(1);
        await check(() =>
            expect(overlay.textContent).toContain("請下載原始檔案"),
        );
        expect(overlay.querySelector("img, video, model-viewer")).toBeNull();
        expect(overlay.querySelector("a")?.getAttribute("href")).toBe(
            `/api/v1/download/${replacementId}`,
        );
        move(-1);
        await check(() => expect(video()).toBeTruthy());
        const lastVideo = video();
        if (!lastVideo) throw new Error("Missing WebM player");
        hover("mouseleave", 200);
        expect(video()).toBeNull();
        expect(lastVideo.hasAttribute("src")).toBe(false);
        expect(pause).toHaveBeenCalledTimes(3);
        expect(load).toHaveBeenCalledTimes(3);
    } finally {
        vi.useRealTimers();
        fixture.destroy();
        vi.restoreAllMocks();
    }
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

it("reorders only the view while preserving the cover, open preview and structural cursors", async () => {
    const parent = createItem(parentId, null);
    const file = createItem(thirdId);
    file.placement.position = "2";
    const { fixture, host, overlay, request, getCover, check } = renderBrowser(
        ({ query }) => {
            if (query.scope.type === "ROOT") {
                return createPage(
                    query.sort?.[0].field === "name"
                        ? [file, parent]
                        : [parent, file],
                );
            }
            if (query.cursor === "structural")
                return createPage([createItem(secondId)], null, "back");
            return createPage([createItem(firstId)], "structural");
        },
    );
    fixture.detectChanges();
    const sortControl = fixture.debugElement
        .query(By.directive(SortArchiveComponent))
        .injector.get(SortArchiveComponent);
    const preview = () =>
        overlay
            .querySelector("entity-archive-preview img")
            ?.getAttribute("src");
    await check(() =>
        expect(host.querySelector("article img")?.getAttribute("src")).toBe(
            `/api/v1/raw/${firstId}`,
        ),
    );
    const article = host.querySelector("article");
    if (!article) throw new Error("Missing archive card");
    article.dispatchEvent(new MouseEvent("mouseenter"));
    await check(() => expect(preview()).toBe(`/api/v1/raw/${firstId}`));
    article.dispatchEvent(new WheelEvent("wheel", { deltaY: 1 }));
    await check(() => expect(preview()).toBe(`/api/v1/raw/${secondId}`));

    for (const direction of ["asc", "desc"] as const) {
        const sortList = [
            { field: "name", direction },
            { field: "updatedAt", direction: "asc" },
        ] as const;
        for (const sort of [[...sortList], [...sortList].reverse()]) {
            sortControl.sortList.set(sort);
            await check(() => {
                expect(request.mock.calls.at(-1)?.[0].query.sort).toEqual(sort);
                expect(
                    host.querySelectorAll("article")[
                        sort[0].field === "name" ? 1 : 0
                    ],
                ).toBe(article);
                expect(article.querySelector("img")?.getAttribute("src")).toBe(
                    `/api/v1/raw/${firstId}`,
                );
                expect(preview()).toBe(`/api/v1/raw/${secondId}`);
            });
        }
    }
    article.dispatchEvent(new WheelEvent("wheel", { deltaY: -1 }));
    await check(() => expect(preview()).toBe(`/api/v1/raw/${firstId}`));
    expect(getCover).toHaveBeenCalledTimes(1);
    expect(
        request.mock.calls
            .filter(([{ query }]) => query.scope.type === "PARENT")
            .map(([{ query }]) => [query.sort, query.cursor]),
    ).toEqual([
        [undefined, null],
        [undefined, "structural"],
    ]);
    expect(
        request.mock.calls
            .filter(([{ query }]) => query.scope.type === "ROOT")
            .every(([{ query }]) => query.cursor === null),
    ).toBe(true);
    expect([parent.placement.position, file.placement.position]).toEqual([
        "1",
        "2",
    ]);
});

it("shares collection selection, Space, arrows and right-click with the existing preview", async () => {
    const idList = [firstId, secondId, thirdId];
    const { fixture, host, overlay, check } = renderBrowser(() =>
        createPage(idList.map((id) => createItem(id))),
    );
    await check(() => expect(host.querySelectorAll("article")).toHaveLength(3));
    const store = fixture.componentInstance.store;
    const click = (index: number, init: MouseEventInit) => {
        host.querySelectorAll("article")[index].dispatchEvent(
            new MouseEvent("click", { ...init, bubbles: true, cancelable: true }),
        );
        fixture.detectChanges();
    };
    const press = (key: string, init: KeyboardEventInit = {}) => {
        const event = new KeyboardEvent("keydown", { key, ...init, cancelable: true });
        document.dispatchEvent(event);
        fixture.detectChanges();
        return event.defaultPrevented;
    };
    click(0, { ctrlKey: true });
    expect(store.selectedIdList()).toEqual([firstId]);
    click(2, { shiftKey: true });
    expect(store.selectedIdList()).toEqual(idList);
    click(1, { metaKey: true });
    expect(store.selectedIdList()).toEqual([firstId, thirdId]);
    press("a", { metaKey: true });
    expect(store.selectedIdList()).toEqual(idList);
    press("Escape");
    expect(store.hasSelection()).toBe(false);
    click(0, { ctrlKey: true });
    press(" ");
    await check(() => expect(overlay.textContent).toContain(firstId));
    // The cover renders before the sibling query is ready to navigate.
    await check(() => expect(press("ArrowRight")).toBe(true));
    await check(() => expect(overlay.textContent).toContain(secondId));
    press("ArrowLeft");
    await check(() => expect(overlay.textContent).toContain(firstId));
    const right = new MouseEvent("contextmenu", { button: 2, bubbles: true, cancelable: true });
    overlay.querySelector("entity-archive-preview")!.dispatchEvent(right);
    fixture.detectChanges();
    expect(right.defaultPrevented).toBe(true);
    expect(overlay.querySelector("entity-archive-preview")).toBeNull();
    expect(store.selectedIdList()).toEqual([firstId]);
    press(" ");
    press(" ");
    expect(overlay.querySelector("entity-archive-preview")).toBeNull();
    press("Escape");
    expect(store.hasSelection()).toBe(false);
});
