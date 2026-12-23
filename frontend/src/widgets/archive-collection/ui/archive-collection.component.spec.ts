import { HttpErrorResponse } from "@angular/common/http";
import { CdkDrag, CdkDragPreview, CdkDropList } from "@angular/cdk/drag-drop";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { DialogService, DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DeleteArchiveDialogComponent } from "#app/features/delete-archive";
import { ReorderArchiveComponent } from "#app/features/reorder-archive";
import { UploadDropDirective } from "#app/features/upload-file";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveQueryBody } from "#app/shared/api/model";
import { OverflowTextDirective } from "#app/shared/ui/overflow-text";
import { OverlayPanelDirective } from "#app/shared/ui/overlay-panel";
import { ArchiveCollectionComponent } from "./archive-collection.component";
import { ArchiveCollectionToolbarComponent } from "./archive-collection-toolbar/archive-collection-toolbar.component";

const firstId = "00000000-0000-4000-8000-000000000001";
const lastId = "00000000-0000-4000-8000-000000000002";
const parentId = "00000000-0000-4000-8000-000000000003";

function createPage(last: boolean) {
    const id = last ? lastId : firstId;
    return {
        type: "LIST_ARCHIVE",
        data: {
            archiveList: [
                {
                    archive: {
                        id,
                        name: id,
                        type: "FILE_CONTAINER",
                        status: "ACTIVE",
                        createdAt: "2026-01-01T00:00:00Z",
                        updatedAt: "2026-01-01T00:00:00Z",
                        deletedAt: null,
                        publishedDate: null,
                        description: null,
                    },
                    placement: {
                        parent: { type: "ROOT" },
                        position: "1",
                        deletedAt: null,
                        deletionId: null,
                    },
                    currentFileId: id,
                },
            ],
            pagination: {
                total: 2,
                pageSize: 1,
                nextCursor: last ? null : "next",
                previousCursor: last ? "previous" : null,
                hasNextPage: !last,
                hasPreviousPage: last,
            },
        },
    };
}

async function renderCollection() {
    const query = vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    );
    const order = vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] });
    const save = vi.fn().mockResolvedValue({ workflowId: "order" });
    const status = vi.fn().mockResolvedValue({ status: "SUCCESS" });
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => new QueryClient()),
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveQuery: query,
                    postApiV1ArchiveOrderList: order,
                    postApiV1ArchiveReorder: save,
                    getApiV1ArchiveReorderWorkflowId: status,
                },
            },
        ],
    });
    const fixture = TestBed.createComponent(ArchiveCollectionComponent);
    fixture.componentRef.setInput("scope", { type: "PARENT", parentId });
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    // The navigation fixtures use one archive per API page.
    const toolbar = fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent);
    toolbar.columnCount.set(1);
    fixture.detectChanges();
    const reorder = fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent);
    const drop = fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective);
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1);
        expect(reorder.canStart()).toBe(true);
    });
    function clickButton(label: string) {
        const button = Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        );
        if (!button || button.disabled)
            throw new Error(`Missing enabled button: ${label}`);
        button.click();
        fixture.detectChanges();
    }
    return { fixture, host, reorder, drop, order, query, save, status, clickButton };
}

it("keeps grid cards cover-only and preserves clicks on the list name", async () => {
    const { fixture } = await renderCollection();
    const toolbar = fixture.debugElement.query(By.directive(ArchiveCollectionToolbarComponent));
    expect(fixture.debugElement.query(By.directive(OverflowTextDirective))).toBeNull();
    toolbar.componentInstance.viewMode.set("list");
    fixture.detectChanges();
    const name: HTMLElement = fixture.debugElement.query(
        By.directive(OverflowTextDirective),
    ).nativeElement;
    expect(name.textContent?.trim()).toBe(firstId);
    const collection = fixture.componentInstance;
    const click = vi.fn();
    const doubleClick = vi.fn();
    const middleClick = vi.fn();
    collection.archiveClick.subscribe(click);
    collection.archiveDoubleClick.subscribe(doubleClick);
    collection.archiveMiddleClick.subscribe(middleClick);
    name.click();
    name.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
    name.dispatchEvent(new MouseEvent("auxclick", { bubbles: true, button: 1 }));
    expect(click).toHaveBeenCalledExactlyOnceWith(firstId);
    expect(doubleClick).toHaveBeenCalledExactlyOnceWith(firstId);
    expect(middleClick).toHaveBeenCalledExactlyOnceWith(firstId);
});

it("only pauses the list preview while hovering an overflowing name", async () => {
    const { fixture } = await renderCollection();
    const toolbar = fixture.debugElement.query(By.directive(ArchiveCollectionToolbarComponent));
    toolbar.componentInstance.viewMode.set("list");
    fixture.detectChanges();
    const label = fixture.debugElement.query(By.directive(OverflowTextDirective));
    const panel = fixture.debugElement.query(By.directive(OverlayPanelDirective))
        .injector.get(OverlayPanelDirective);
    const name: HTMLElement = label.nativeElement;
    name.dispatchEvent(new Event("mouseenter"));
    fixture.detectChanges();
    expect(panel.paused()).toBe(false);
    Object.defineProperty(name, "clientWidth", { value: 100 });
    Object.defineProperty(name.firstElementChild, "scrollWidth", { value: 200 });
    name.textContent = "Long archive name";
    await Promise.resolve();
    fixture.detectChanges();
    expect(panel.paused()).toBe(true);
    expect(document.querySelector('[role="tooltip"]')?.textContent).toContain("Long archive name");
    name.dispatchEvent(new Event("mouseleave"));
    fixture.detectChanges();
    expect(panel.paused()).toBe(false);
    expect(document.querySelector('[role="tooltip"]')).toBeNull();
});

it("applies a reordered draft once, resets pagination and only permits manual position ASC", async () => {
    const { fixture, host, reorder, query, order, save, clickButton } =
        await renderCollection();
    clickButton("下一頁");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.textContent).toContain("第 2 / 2 頁");
    });
    clickButton("排序 ·");
    clickButton("新增條件");
    clickButton("名稱升冪，切換為降冪");
    expect(reorder.canStart()).toBe(true);
    expect(query).toHaveBeenCalledTimes(2);
    clickButton("套用");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.textContent).toContain("第 1 / 2 頁");
    });
    const sort = [
        { field: "position", direction: "asc" },
        { field: "name", direction: "desc" },
    ];
    expect(query).toHaveBeenCalledTimes(3);
    expect(query.mock.calls[2][0].query).toMatchObject({ cursor: null, sort });
    expect(reorder.canStart()).toBe(false);
    await reorder.start();
    expect(order).not.toHaveBeenCalled();
    const archiveDrag = fixture.debugElement.query(
        By.css(".archive-collection__drag-item"),
    );
    expect(archiveDrag.injector.get(CdkDrag).disabled).toBe(true);

    clickButton("排序 ·");
    const list = fixture.debugElement.query(By.css("feature-sort-archive ol"));
    expect(list.injector.get(CdkDropList)).toBeDefined();
    list.triggerEventHandler("cdkDropListDropped", {
        previousIndex: 1,
        currentIndex: 0,
    });
    fixture.detectChanges();
    expect(query).toHaveBeenCalledTimes(3);
    clickButton("套用");
    expect(query.mock.calls[3][0].query).toMatchObject({
        cursor: null,
        sort: [...sort].reverse(),
    });
    expect(query.mock.calls[2][0].query.sort).toEqual(sort);

    clickButton("排序 ·");
    clickButton("重設排序");
    expect(query).toHaveBeenCalledTimes(4);
    clickButton("套用");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(reorder.canStart()).toBe(true);
    });
    expect(save).not.toHaveBeenCalled();
    expect(query.mock.calls[4][0].query).toMatchObject({
        cursor: null,
        sort: [{ field: "position", direction: "asc" }],
    });
});

it("validates every page and saves the reordered ids under the same parent", async () => {
    const { fixture, host, reorder, drop, query, order, save } =
        await renderCollection();
    expect(order).not.toHaveBeenCalled();
    await reorder.start();
    fixture.detectChanges();
    expect(order).toHaveBeenCalledWith({
        parent: { type: "ARCHIVE", archiveId: parentId },
    });
    expect(query.mock.calls.map(([body]) => body.query.cursor)).toEqual([
        null,
        null,
        "next",
    ]);
    expect(drop.disabled()).toBe(true);
    expect(host.querySelectorAll("entity-archive-card")).toHaveLength(2);
    const archiveDrag = fixture.debugElement.query(
        By.css(".archive-collection__drag-item"),
    );
    expect(archiveDrag.injector.get(CdkDrag).disabled).toBe(false);
    const saveButton = host.querySelectorAll<HTMLButtonElement>(
        "feature-reorder-archive button",
    )[1];
    expect(saveButton.disabled).toBe(true);
    reorder.move(1, 0);
    fixture.detectChanges();
    expect(reorder.archiveList().map((item) => item.archive.id)).toEqual([
        lastId,
        firstId,
    ]);
    saveButton.click();
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(save).toHaveBeenCalledWith({
            parent: { type: "ARCHIVE", archiveId: parentId },
            expectedCollectionRevision: "7",
            orderedArchiveIdList: [lastId, firstId],
        });
        expect(drop.disabled()).toBe(false);
    });
});

it("prevents duplicate fields and discards edits on cancel, including keyboard reordering", async () => {
    const { fixture, host, query, clickButton, reorder } =
        await renderCollection();
    clickButton("排序 ·");
    const fieldList = () =>
        Array.from(
            host.querySelectorAll<HTMLSelectElement>(
                "feature-sort-archive select",
            ),
        );
    const [field] = fieldList();
    expect(Array.from(field.options, (option) => option.value)).toEqual([
        "position",
        "name",
        "createdAt",
        "updatedAt",
    ]);
    field.value = "updatedAt";
    field.dispatchEvent(new Event("change"));
    fixture.detectChanges();
    clickButton("新增條件");
    clickButton("新增條件");
    clickButton("新增條件");
    expect(fieldList().map((select) => select.value)).toEqual([
        "updatedAt",
        "position",
        "name",
        "createdAt",
    ]);
    for (const select of fieldList()) {
        expect(
            Array.from(select.options).filter((option) => !option.disabled),
        ).toHaveLength(1);
    }
    const add = Array.from(host.querySelectorAll("button")).find(
        (button) => button.textContent?.trim() === "新增條件",
    );
    expect(add?.disabled).toBe(true);
    clickButton("移除名稱");
    clickButton("上移手動位置");
    expect(fieldList().map((select) => select.value)).toEqual([
        "position",
        "updatedAt",
        "createdAt",
    ]);
    clickButton("取消");
    clickButton("排序 ·");
    expect(fieldList().map((select) => select.value)).toEqual(["position"]);
    expect(query).toHaveBeenCalledTimes(1);
    clickButton("手動位置升冪，切換為降冪");
    clickButton("套用");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelector("entity-archive-card")).toBeTruthy();
    });
    expect(reorder.canStart()).toBe(false);
    expect(query).toHaveBeenCalledTimes(2);
});

it("refuses inconsistent order snapshots and discards drafts when changing scope", async () => {
    const { fixture, host, reorder, order, save } = await renderCollection();
    order.mockResolvedValueOnce({ collectionRevision: "7", orderedChildIdList: [lastId, firstId] });
    await reorder.start();
    fixture.detectChanges();
    expect(reorder.active()).toBe(false);
    expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "不一致",
    );
    await reorder.start();
    fixture.detectChanges();
    expect(reorder.active()).toBe(true);
    reorder.move(1, 0);
    fixture.componentRef.setInput("scope", { type: "ROOT" });
    fixture.detectChanges();
    expect(reorder.active()).toBe(false);
    expect(save).not.toHaveBeenCalled();
});

it("keeps selection and filtering out of manual ordering and supports list pagination", async () => {
    const { fixture, host, reorder, order } = await renderCollection();
    const toolbar = fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent);
    toolbar.viewMode.set("list");
    fixture.detectChanges();
    expect(host.querySelectorAll("entity-archive-list-item")).toHaveLength(1);
    const next = Array.from(host.querySelectorAll("button")).find(
        (button) => button.textContent?.trim() === "下一頁",
    );
    next?.click();
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.textContent).toContain("第 2 / 2 頁");
    });
    fixture.componentRef.setInput("selectionMode", true);
    fixture.detectChanges();
    await reorder.start();
    expect(reorder.canStart()).toBe(false);
    fixture.componentRef.setInput("selectionMode", false);
    toolbar.searchQuery.set("filtered");
    fixture.detectChanges();
    await reorder.start();
    expect(order).not.toHaveBeenCalled();
    expect(host.textContent).not.toContain("第 2 / 2 頁");
});

it.each(["grid", "list"] as const)(
    "keeps the %s anchor while alternating directions after eviction",
    async (viewMode) => {
        const { fixture, host, query } = await renderCollection();
        const toolbar = fixture.debugElement
            .query(By.directive(ArchiveCollectionToolbarComponent))
            .injector.get(ArchiveCollectionToolbarComponent);
        const cursorList = [
            null,
            "second",
            "third",
            "fourth",
            "fifth",
            "sixth",
        ];
        const previousList = [
            null,
            "beforeB",
            "beforeC",
            "beforeD",
            "beforeE",
            "beforeF",
        ];
        const idList = cursorList.map(
            (_, index) => firstId.slice(0, -1) + (index + 1),
        );
        query.mockClear();
        query.mockImplementation(async ({ query }) => {
            const token = query.cursor ?? null;
            const forwardIndex = cursorList.indexOf(token);
            const index =
                forwardIndex >= 0
                    ? forwardIndex
                    : previousList.indexOf(token) - 1;
            const page = createPage(false);
            page.data.archiveList[0].archive.id = idList[index];
            page.data.pagination = {
                total: idList.length,
                pageSize: 1,
                hasNextPage: index < idList.length - 1,
                hasPreviousPage: index > 0,
                nextCursor: cursorList[index + 1] ?? null,
                previousCursor: previousList[index],
            };
            return page;
        });
        toolbar.viewMode.set(viewMode);
        toolbar.sortList.set([
            { field: "updatedAt", direction: "desc" },
            { field: "name", direction: "asc" },
        ]);
        toolbar.loadMode.set("infinite");
        fixture.detectChanges();
        await vi.waitFor(() => {
            fixture.detectChanges();
            expect(query).toHaveBeenCalledTimes(3);
        });
        const viewport = host.querySelector<HTMLElement>(
            ".archive-collection__viewport",
        );
        if (!viewport) throw new Error("Missing archive viewport");
        const getIdList = () =>
            fixture.componentInstance
                .archiveList()
                .map((item) => item.archive.id);
        expect(getIdList()).toEqual(idList.slice(0, 1));
        const archiveItem = fixture.debugElement.query(
            By.css("entity-archive-card, entity-archive-list-item"),
        );
        expect(archiveItem.componentInstance.scope()).toEqual({
            type: "PARENT",
            parentId,
        });
        Object.defineProperties(viewport, {
            clientHeight: { value: 200 },
            scrollHeight: { value: 1000 },
        });
        const scrollTo = (position: number) => {
            viewport.scrollTop = position;
            viewport.dispatchEvent(new Event("scroll"));
        };
        for (let index = 1; index < idList.length; index++) {
            scrollTo(800);
            await vi.waitFor(() => {
                fixture.detectChanges();
                expect(getIdList().at(-1)).toBe(idList[index]);
            });
        }
        expect(getIdList()).toEqual(idList.slice(1));
        const selector = ".archive-collection__drag-item";
        const anchor = viewport.querySelector<HTMLElement>(selector);
        if (!anchor) throw new Error("Missing leading archive");
        const height = viewMode === "grid" ? 180 : 64;
        vi.spyOn(anchor, "getBoundingClientRect").mockImplementation(() => {
            const index = Array.from(
                viewport.querySelectorAll(selector),
            ).indexOf(anchor);
            return new DOMRect(
                0,
                index * height - viewport.scrollTop,
                120,
                height,
            );
        });
        scrollTo(12);
        scrollTo(800);
        scrollTo(12);
        await vi.waitFor(() => {
            fixture.detectChanges();
            expect(getIdList()).toEqual(idList.slice(0, 5));
            expect(viewport.scrollTop).toBe(12 + height);
            expect(anchor.getBoundingClientRect().top).toBe(-12);
        });
        expect(
            query.mock.calls.filter(
                ([body]) => body.query.cursor === "beforeB",
            ),
        ).toHaveLength(1);
        scrollTo(800);
        await vi.waitFor(() => {
            fixture.detectChanges();
            expect(getIdList()).toEqual(idList.slice(1));
        });
        for (const [body] of query.mock.calls) {
            expect(body.query.sort).toEqual(toolbar.sortList());
        }
    },
);

it("normalizes toolbar filters and ignores a late page from the previous search", async () => {
    const { fixture, host, query, clickButton } = await renderCollection();
    let finishOld!: (page: ReturnType<typeof createPage>) => void;
    query.mockImplementationOnce(
        () =>
            new Promise((resolve) => {
                finishOld = resolve;
            }),
    );
    const next = Array.from(host.querySelectorAll("button")).find(
        (item) => item.textContent?.trim() === "下一頁",
    );
    next?.click();
    expect(query.mock.calls.at(-1)?.[0].query.cursor).toBe("next");
    const input = host.querySelector<HTMLInputElement>('input[type="search"]');
    if (!input) throw new Error("Missing search input");
    const [work, series] = host.querySelectorAll<HTMLInputElement>(
        'details input[type="checkbox"]',
    );
    work.click();
    series.click();
    input.value = "   book  ";
    input.dispatchEvent(new Event("input"));
    clickButton("排序 ·");
    clickButton("手動位置升冪，切換為降冪");
    clickButton("套用");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(query.mock.calls.at(-1)?.[0].query).toMatchObject({
            cursor: null,
            search: "book",
            archiveType: ["SERIES", "WORK"],
            sort: [{ field: "position", direction: "desc" }],
        });
        expect(host.textContent).toContain("第 1 / 2 頁");
    });

    finishOld(createPage(true));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(
        fixture.componentInstance.archiveList().map((item) => item.archive.id),
    ).toEqual([firstId]);
    expect(host.textContent).toContain("第 1 / 2 頁");
    work.click();
    fixture.detectChanges();
    expect(query.mock.calls.at(-1)?.[0].query.archiveType).toEqual(["SERIES"]);
});

it.each(["offline", "conflict", "worker", "unconfirmed"])(
    "restores order and selection on %s failure",
    async (reason) => {
        const { fixture, host, reorder, save, status, clickButton } = await renderCollection();
        if (reason === "unconfirmed") status.mockRejectedValueOnce(new Error("offline"));
        else if (reason === "worker") status.mockResolvedValueOnce({ status: "FAILED" });
        else
            save.mockRejectedValueOnce(
                reason === "conflict"
                    ? new HttpErrorResponse({ status: 409 })
                    : new Error("offline"),
            );
        fixture.componentInstance.selection.select(firstId);
        fixture.detectChanges();
        await reorder.start();
        reorder.move(1, 0);
        fixture.detectChanges();
        clickButton("儲存");
        await vi.waitFor(() => {
            fixture.detectChanges();
            expect(host.querySelector('[role="alert"]')?.textContent).toContain(
                reason === "conflict"
                    ? "集合已變更"
                    : reason === "unconfirmed"
                      ? "尚未確認結果"
                      : "無法儲存",
            );
        });
        expect(reorder.active()).toBe(false);
        expect(save).toHaveBeenCalledTimes(1);
        expect(fixture.componentInstance.selection.selectedIdList()).toEqual([firstId]);
        expect(fixture.componentInstance.archiveList()[0].archive.id).toBe(firstId);
        await reorder.start();
        expect(reorder.archiveList().map((item) => item.archive.id)).toEqual([firstId, lastId]);
    },
);

async function renderGrid(
    total: number,
    infinite = false,
    depth = 0,
    pending?: Promise<void>,
) {
    const { fixture, host, query, clickButton } = await renderCollection();
    const toolbar = fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent);
    const idList = Array.from(
        { length: total },
        (_, index) =>
            firstId.slice(0, -12) + String(index + 1).padStart(12, "0"),
    );
    query.mockClear();
    query.mockImplementation(async ({ query }) => {
        const start = Number(query.cursor ?? 0);
        if (start === 30) await pending;
        const page = createPage(false);
        const item = page.data.archiveList[0];
        page.data.archiveList = idList.slice(start, start + 30).map((id) => ({
            ...item,
            archive: { ...item.archive, id, name: id },
            currentFileId: id,
        }));
        page.data.pagination = {
            total,
            pageSize: 30,
            hasPreviousPage: start > 0,
            previousCursor: start > 0 ? String(start - 30) : null,
            hasNextPage: start + 30 < total,
            nextCursor: start + 30 < total ? String(start + 30) : null,
        };
        return page;
    });
    fixture.componentRef.setInput("prefetchPageCount", depth);
    toolbar.loadMode.set(infinite ? "infinite" : "pagination");
    toolbar.searchQuery.set("grid");
    fixture.detectChanges();
    const expectRange = async (start: number, end: number) => {
        await vi.waitFor(
            () => {
                fixture.detectChanges();
                expect(
                    fixture.componentInstance
                        .archiveList()
                        .map((item) => item.archive.id),
                ).toEqual(idList.slice(start, end));
                expect(
                    host.querySelectorAll("entity-archive-card"),
                ).toHaveLength(end - start);
            },
            { timeout: 3000 },
        );
    };
    const changeColumns = (count: number) => {
        toolbar.columnCount.set(count);
        fixture.detectChanges();
    };
    const getCursorList = () =>
        query.mock.calls.map(([body]) => body.query.cursor);
    await expectRange(0, Math.min(30, total));
    return {
        fixture,
        host,
        toolbar,
        clickButton,
        changeColumns,
        expectRange,
        getCursorList,
        query,
    };
}

it("fills 1–12 columns from one shared page and preserves numbered page boundaries", async () => {
    const { changeColumns, expectRange, getCursorList, clickButton, query } =
        await renderGrid(72);
    for (let count = 1; count <= 12; count++) {
        changeColumns(count);
        await expectRange(0, Math.ceil(30 / count) * count);
    }
    expect(getCursorList()).toEqual([null, "30"]);
    changeColumns(7);
    await expectRange(0, 35);
    clickButton("下一頁");
    await expectRange(35, 63);
    clickButton("下一頁");
    await expectRange(63, 72);
    expect(getCursorList()).toEqual([null, "30", "60"]);
    clickButton("上一頁");
    await expectRange(35, 63);
    expect(query.mock.calls.every(([body]) => body.query.pageSize === 30)).toBe(
        true,
    );
});

it.each([0, 2])(
    "shares infinite scroll and row requests at prefetch depth %i",
    async (depth) => {
        const {
            host,
            changeColumns,
            expectRange,
            getCursorList,
            toolbar,
            fixture,
        } = await renderGrid(68, true, depth);
        expect(getCursorList()).toEqual(depth ? [null, "30", "60"] : [null]);
        changeColumns(8);
        await expectRange(0, 32);
        const viewport = host.querySelector(".archive-collection__viewport")!;
        for (let i = 0; i < 5; i++) viewport.dispatchEvent(new Event("scroll"));
        await expectRange(0, 64);
        toolbar.viewMode.set("list");
        fixture.detectChanges();
        expect(host.querySelectorAll("entity-archive-list-item")).toHaveLength(
            60,
        );
        toolbar.viewMode.set("grid");
        fixture.detectChanges();
        await expectRange(0, 64);
        viewport.dispatchEvent(new Event("scroll"));
        await expectRange(0, 68);
        expect(getCursorList()).toEqual([null, "30", "60"]);
    },
);

it("coalesces rapid column changes and consumes a short final page without an empty next page", async () => {
    let resolvePage!: () => void;
    const pending = new Promise<void>((resolve) => {
        resolvePage = resolve;
    });
    const {
        changeColumns,
        expectRange,
        getCursorList,
        host,
        fixture,
        clickButton,
    } = await renderGrid(31, false, 0, pending);
    for (const count of [4, 7, 6, 8, 10, 11, 12]) {
        changeColumns(count);
        await Promise.resolve();
    }
    resolvePage();
    await expectRange(0, 31);
    expect(getCursorList()).toEqual([null, "30"]);
    expect(host.textContent).toContain("第 1 / 1 頁");
    changeColumns(6);
    await expectRange(0, 30);
    expect(fixture.componentInstance.totalPage()).toBe(2);
    clickButton("下一頁");
    await expectRange(30, 31);
    changeColumns(4);
    await expectRange(0, 31);
    expect(host.textContent).toContain("第 1 / 1 頁");
});

function prepareMarquee(host: HTMLElement) {
    const viewport = host.querySelector<HTMLElement>(".archive-collection__viewport")!;
    const getItemList = () =>
        Array.from(viewport.querySelectorAll<HTMLElement>("[data-marquee-id]"));
    Object.defineProperties(viewport, {
        clientWidth: { value: 200 },
        clientHeight: { value: 200 },
        scrollWidth: { value: 200 },
        scrollHeight: { get: () => Math.max(200, getItemList().length * 10) },
    });
    viewport.getBoundingClientRect = () => new DOMRect(0, 0, 200, 200);
    const send = (type: string, x: number, y: number, init: PointerEventInit = {}) =>
        viewport.dispatchEvent(
            new PointerEvent(type, {
                pointerType: "mouse",
                pointerId: 1,
                bubbles: true,
                clientX: x,
                clientY: y,
                ...init,
            }),
        );
    return { viewport, getItemList, send };
}

it("preserves selection across cursor pages and clears only after confirmed batch deletion", async () => {
    const { fixture, host, clickButton } = await renderCollection();
    const { selection } = fixture.componentInstance;
    const { send, getItemList } = prepareMarquee(host);
    const selectPage = (shiftKey: boolean) => {
        getItemList()[0].getBoundingClientRect = () => new DOMRect(20, 20, 60, 60);
        send("pointerdown", 5, 5, { shiftKey });
        send("pointermove", 50, 50);
        send("pointerup", 50, 50);
        fixture.detectChanges();
    };
    selectPage(false);
    clickButton("下一頁");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(getItemList()[0].dataset["marqueeId"]).toBe(lastId);
    });
    selectPage(true);
    const cancel = new DynamicDialogRef();
    const confirm = new DynamicDialogRef();
    const open = vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValueOnce(cancel)
        .mockReturnValueOnce(confirm);
    clickButton("刪除選取項目");
    expect(open).toHaveBeenCalledWith(
        DeleteArchiveDialogComponent,
        expect.objectContaining({
            inputValues: {
                parent: { type: "ARCHIVE", archiveId: parentId },
                archiveIdList: [firstId, lastId],
            },
        }),
    );
    cancel.close();
    expect(selection.selectedIdList()).toEqual([firstId, lastId]);
    clickButton("刪除選取項目");
    confirm.close({ deleted: true });
    await vi.waitFor(() => expect(selection.hasSelection()).toBe(false));
});

it("gives file uploads priority without interfering with their drag events", async () => {
    const { fixture, host } = await renderCollection();
    const { viewport, send } = prepareMarquee(host);
    const drag = (type: string) => {
        viewport.dispatchEvent(
            Object.assign(new Event(type, { bubbles: true }), {
                dataTransfer: { types: ["Files"] },
            }),
        );
        fixture.detectChanges();
    };
    send("pointerdown", 5, 5);
    send("pointermove", 80, 80);
    expect(host.querySelector(".marquee-selection")).toBeTruthy();
    drag("dragenter");
    expect(host.querySelector(".marquee-selection")).toBeNull();
    expect(host.querySelector(".archive-collection__drop-overlay")).toBeTruthy();
    send("pointerdown", 5, 5);
    send("pointermove", 80, 80);
    expect(host.querySelector(".marquee-selection")).toBeNull();
    drag("dragleave");
    expect(host.querySelector(".archive-collection__drop-overlay")).toBeNull();
});

it.each([0, 2])(
    "selects newly rendered rows at a stationary edge with prefetch depth %i",
    async (depth) => {
        const { fixture, host, expectRange, getCursorList, toolbar } = await renderGrid(
            31,
            true,
            depth,
        );
        const { selection } = fixture.componentInstance;
        const { viewport, getItemList, send } = prepareMarquee(host);
        const original = HTMLElement.prototype.getBoundingClientRect;
        const measure = vi
            .spyOn(HTMLElement.prototype, "getBoundingClientRect")
            .mockImplementation(function (this: HTMLElement) {
                if (!this.hasAttribute("data-marquee-id")) return original.call(this);
                return new DOMRect(
                    20,
                    getItemList().indexOf(this) * 10 - viewport.scrollTop,
                    100,
                    9,
                );
            });
        try {
            send("pointerdown", 5, 1);
            send("pointermove", 90, 200);
            await expectRange(0, 31);
            await vi.waitFor(() => expect(selection.selectedCount()).toBe(31));
            send("pointerup", 90, 200);
            expect(getCursorList()).toEqual([null, "30"]);
            toolbar.viewMode.set("list");
            fixture.detectChanges();
            expect(
                host.querySelectorAll('entity-archive-list-item [aria-label="已選取"]'),
            ).toHaveLength(31);
            fixture.componentRef.setInput("scope", { type: "ROOT" });
            fixture.detectChanges();
            expect(selection.hasSelection()).toBe(false);
        } finally {
            measure.mockRestore();
        }
    },
);

it.each(["grid", "list"] as const)(
    "previews and moves a cross-page group in %s with one save",
    async (mode) => {
        const { fixture, host, order, query, reorder, save, status, clickButton } =
            await renderCollection();
        const toolbar = fixture.debugElement
            .query(By.directive(ArchiveCollectionToolbarComponent))
            .injector.get(ArchiveCollectionToolbarComponent);
        toolbar.viewMode.set(mode);
        const { selection, archiveClick, archiveDoubleClick } = fixture.componentInstance;
        const click = vi.fn();
        archiveClick.subscribe(click);
        archiveDoubleClick.subscribe(click);
        const third = firstId.slice(0, -1) + "4";
        const fourth = firstId.slice(0, -1) + "5";
        const idList = [firstId, lastId, third, fourth];
        order.mockResolvedValue({ orderedChildIdList: idList, collectionRevision: "8" });
        query.mockImplementation(async ({ query }) => {
            const index = Number(query.cursor ?? 0);
            const page = createPage(index === 3);
            const item = page.data.archiveList[0];
            item.archive.id = item.archive.name = idList[index];
            page.data.pagination = {
                total: 4,
                pageSize: 1,
                hasNextPage: index < 3,
                nextCursor: index < 3 ? String(index + 1) : null,
                hasPreviousPage: index !== 0,
                previousCursor: index ? String(index - 1) : null,
            };
            return page;
        });
        selection.setSelected([third, firstId]);
        fixture.detectChanges();
        expect(reorder.active()).toBe(false);
        reorder.move(0, 3);
        await reorder.start();
        fixture.detectChanges();
        expect(query.mock.calls.slice(-4).map(([body]) => body.query.cursor)).toEqual([
            null,
            "1",
            "2",
            "3",
        ]);
        const previewList = fixture.debugElement.queryAllNodes(By.directive(CdkDragPreview));
        expect(previewList).toHaveLength(2);
        const preview = previewList[0].injector
            .get(CdkDragPreview)
            .templateRef.createEmbeddedView({});
        try {
            preview.detectChanges();
            expect(preview.rootNodes[0].textContent).toContain(firstId);
            expect(preview.rootNodes[0].textContent).toContain("2 筆");
        } finally {
            preview.destroy();
        }
        const article = host.querySelector("article")!;
        article.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        article.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        expect(click).not.toHaveBeenCalled();
        const list = fixture.debugElement.query(By.css(".archive-collection__" + mode));
        const drop = (id: string, inside: boolean) =>
            list.triggerEventHandler("cdkDropListDropped", {
                previousIndex: 0,
                currentIndex: 3,
                item: { data: id },
                isPointerOverContainer: inside,
            });
        drop(firstId, false);
        drop(third, true);
        expect(reorder.archiveList().map((item) => item.archive.id)).toEqual(idList);
        drop(firstId, true);
        fixture.detectChanges();
        const expectedList = [lastId, fourth, firstId, third];
        expect(reorder.archiveList().map((item) => item.archive.id)).toEqual(expectedList);
        status.mockResolvedValueOnce({ status: "PENDING" });
        clickButton("儲存");
        await vi.waitFor(() => expect(status).toHaveBeenCalledWith("order"));
        expect(reorder.saving()).toBe(true);
        expect(reorder.active()).toBe(true);
        await vi.waitFor(
            () => {
                fixture.detectChanges();
                expect(reorder.active()).toBe(false);
            },
            { timeout: 3000 },
        );
        expect(save).toHaveBeenCalledExactlyOnceWith({
            parent: { type: "ARCHIVE", archiveId: parentId },
            expectedCollectionRevision: "8",
            orderedArchiveIdList: expectedList,
        });
        expect(selection.selectedIdList()).toEqual([third, firstId]);
        expect(query.mock.calls.at(-1)?.[0].query.cursor).toBeNull();
    },
);

it("skips a no-op group drop, reversed edit and invalid indices", async () => {
    const { fixture, host, reorder, save } = await renderCollection();
    fixture.componentInstance.selection.setSelected([firstId, lastId]);
    fixture.detectChanges();
    await reorder.start();
    reorder.move(0, 1);
    fixture.componentInstance.selection.clearSelection();
    fixture.detectChanges();
    reorder.move(-1, 1);
    reorder.move(0, 1);
    reorder.move(1, 0);
    fixture.detectChanges();
    const button = host.querySelectorAll<HTMLButtonElement>("feature-reorder-archive button")[1];
    expect(button.disabled).toBe(true);
    button.click();
    expect(save).not.toHaveBeenCalled();
});

it("rejects repeated cursors, incomplete totals and stale selection before editing", async () => {
    const { fixture, reorder, save, query } = await renderCollection();
    query.mockResolvedValueOnce(createPage(false)).mockResolvedValueOnce(createPage(false));
    await reorder.start();
    expect(reorder.active()).toBe(false);
    const partial = createPage(false);
    partial.data.pagination.total = 4;
    query.mockResolvedValueOnce(partial);
    await reorder.start();
    expect(reorder.active()).toBe(false);
    fixture.componentInstance.selection.select("missing");
    fixture.detectChanges();
    await reorder.start();
    expect(reorder.active()).toBe(false);
    expect(save).not.toHaveBeenCalled();
});

it("moves a marquee group in collection order and saves the complete draft", async () => {
    const { fixture, host, query, order, reorder, save, clickButton } = await renderCollection();
    const idList = [firstId, lastId, firstId.slice(0, -1) + "4", firstId.slice(0, -1) + "5"];
    const [a, b, c, d] = idList;
    const { selection } = fixture.componentInstance;
    const { send, getItemList } = prepareMarquee(host);
    getItemList()[0].getBoundingClientRect = () => new DOMRect(20, 20, 60, 60);
    send("pointerdown", 5, 5);
    send("pointermove", 50, 50);
    send("pointerup", 50, 50);
    expect(selection.selectedIdList()).toEqual([a]);

    const page = createPage(true);
    const item = page.data.archiveList[0];
    page.data.archiveList = idList.map((id) => ({
        ...item,
        archive: { ...item.archive, id },
        currentFileId: id,
    }));
    Object.assign(page.data.pagination, {
        total: 4,
        pageSize: 4,
        hasPreviousPage: false,
        previousCursor: null,
    });
    query.mockResolvedValue(page);
    order.mockResolvedValue({ collectionRevision: "11", orderedChildIdList: idList });
    await reorder.start();
    fixture.detectChanges();
    expect(reorder.active()).toBe(true);
    getItemList().forEach((element, index) => {
        element.getBoundingClientRect = () => new DOMRect(20, 10 + index * 40, 60, 30);
    });
    send("pointerdown", 5, 85, { shiftKey: true });
    send("pointermove", 50, 110);
    send("pointerup", 50, 110);
    fixture.detectChanges();
    expect(selection.selectedIdList()).toEqual([a, c]);
    const drop = fixture.debugElement.query(By.css(".archive-collection__grid"));
    const move = (previousIndex: number, currentIndex: number) => {
        drop.triggerEventHandler("cdkDropListDropped", {
            previousIndex, currentIndex, isPointerOverContainer: true,
            item: { data: reorder.archiveList()[previousIndex].archive.id },
        });
        fixture.detectChanges();
        return reorder.archiveList().map((item) => item.archive.id);
    };
    expect(move(0, 3)).toEqual([b, d, a, c]);
    expect(move(3, 0)).toEqual([a, c, b, d]);
    expect(move(3, 2)).toEqual([a, c, d, b]);
    expect(selection.selectedIdList()).toEqual([a, c]);
    clickButton("儲存");
    await vi.waitFor(() =>
        expect(save).toHaveBeenCalledWith({
            parent: { type: "ARCHIVE", archiveId: parentId },
            expectedCollectionRevision: "11",
            orderedArchiveIdList: [a, c, d, b],
        }),
    );
});

it("adds existing children without selection and uses selected IDs for Add to", async () => {
    const { fixture, host, clickButton } = await renderCollection();
    const open = vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValue(new DynamicDialogRef());
    expect(host.textContent).not.toContain("加入至…");
    host.querySelector("summary")!.click();
    clickButton("加入既有子項目");
    expect(open).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
            inputValues: { target: { parent: { type: "ARCHIVE", archiveId: parentId } } },
        }),
    );
    fixture.componentInstance.selection.setSelected([firstId, lastId]);
    fixture.detectChanges();
    clickButton("加入至…");
    expect(open).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
            inputValues: { target: { childArchiveIdList: [firstId, lastId] } },
        }),
    );
});

it("limits F2 to a single selection and routes Delete through the standard confirmation", async () => {
    const { fixture } = await renderCollection();
    const { selection } = fixture.componentInstance;
    const ref = new DynamicDialogRef();
    const open = vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValue(ref);
    const alert = vi.spyOn(window, "alert").mockImplementation(() => {});
    const press = (key: string, repeat = false) =>
        document.dispatchEvent(new KeyboardEvent("keydown", { key, repeat, cancelable: true }));
    try {
        press("F2");
        press("Delete");
        selection.setSelected([firstId, lastId]);
        press("F2");
        expect(alert).not.toHaveBeenCalled();
        selection.setSelected([firstId]);
        fixture.detectChanges();
        press("F2");
        expect(alert).toHaveBeenCalledOnce();
        press("Delete", true);
        expect(open).not.toHaveBeenCalled();
        press("Delete");
        press("Delete");
        expect(open).toHaveBeenCalledExactlyOnceWith(
            DeleteArchiveDialogComponent,
            expect.objectContaining({
                inputValues: {
                    parent: { type: "ARCHIVE", archiveId: parentId },
                    archiveIdList: [firstId],
                },
            }),
        );
        press("Escape");
        expect(selection.selectedIdList()).toEqual([firstId]);
        ref.destroy();
        press("Escape");
        expect(selection.hasSelection()).toBe(false);
    } finally {
        alert.mockRestore();
    }
});
