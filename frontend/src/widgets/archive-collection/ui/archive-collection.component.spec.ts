import { CdkDrag, CdkDropList } from "@angular/cdk/drag-drop";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { ReorderArchiveComponent } from "#app/features/reorder-archive";
import { UploadDropDirective } from "#app/features/upload-file";
import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveQueryBody } from "#app/shared/api/model";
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
        .mockResolvedValue({ orderedChildIdList: [firstId, lastId] });
    const save = vi.fn().mockResolvedValue({});
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => new QueryClient()),
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveQuery: query,
                    postApiV1ArchiveOrderList: order,
                    postApiV1ArchiveReorder: save,
                },
            },
        ],
    });
    const fixture = TestBed.createComponent(ArchiveCollectionComponent);
    fixture.componentRef.setInput("scope", { type: "PARENT", parentId });
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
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
    return { fixture, host, reorder, drop, order, query, save, clickButton };
}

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
    order.mockResolvedValueOnce({ orderedChildIdList: [lastId, firstId] });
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

it("retains the draft on a reorder failure and retries the exact same ordering", async () => {
    const { fixture, host, reorder, save } = await renderCollection();
    save.mockRejectedValueOnce(new Error("offline"));
    await reorder.start();
    reorder.move(1, 0);
    fixture.detectChanges();
    const button = host.querySelectorAll<HTMLButtonElement>(
        "feature-reorder-archive button",
    )[1];
    button.click();
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelector('[role="alert"]')?.textContent).toContain(
            "無法儲存",
        );
    });
    expect(reorder.active()).toBe(true);
    expect(reorder.archiveList().map((item) => item.archive.id)).toEqual([
        lastId,
        firstId,
    ]);

    button.click();
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(reorder.active()).toBe(false);
    });
    expect(save).toHaveBeenCalledTimes(2);
    expect(save.mock.calls[1]).toEqual(save.mock.calls[0]);
});
