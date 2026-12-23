import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api";
import { SelectionStore } from "#app/shared/model/selection-store";
import { ArchiveTrashComponent } from "./archive-trash.component";

function createTrashPage(page: number) {
    return {
        type: "TRASH",
        deletionList: [
            {
                id: `00000000-0000-4000-8000-00000000000${page}`,
                parent: { type: "ROOT" },
                deletedAt: null,
                selectedArchiveList: [],
                affectedArchiveCount: 0,
            },
        ],
        pagination: {
            page,
            pageSize: 30,
            total: 2,
            totalPage: 2,
            hasNextPage: page === 1,
        },
    };
}

it("retains existing deletions while retrying a failed next page", async () => {
    const getTrash = vi
        .fn()
        .mockResolvedValueOnce(createTrashPage(1))
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce(createTrashPage(2));
    TestBed.configureTestingModule({
        providers: [
            SelectionStore,
            provideTanStackQuery(
                () =>
                    new QueryClient({
                        defaultOptions: { queries: { retry: false } },
                    }),
            ),
            {
                provide: DefaultService,
                useValue: { postApiV1ArchiveTrashQuery: getTrash },
            },
        ],
    });
    const fixture = TestBed.createComponent(ArchiveTrashComponent);
    const host: HTMLElement = fixture.nativeElement;
    const getMoreButton = () =>
        host.querySelector<HTMLButtonElement>("section > button");
    for (const label of ["載入更多", "重試載入下一頁"]) {
        await vi.waitFor(() => {
            fixture.detectChanges();
            expect(host.querySelectorAll("article")).toHaveLength(1);
            expect(getMoreButton()?.textContent?.trim()).toBe(label);
        });
        getMoreButton()?.click();
    }
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelectorAll("article")).toHaveLength(2);
        expect(getMoreButton()).toBeNull();
    });
    expect(getTrash.mock.calls.map(([body]) => body.page)).toEqual([1, 2, 2]);
});

async function renderDeletions() {
    const page = createTrashPage(1);
    const deletionList = [1, 2].map((index) => ({
        ...createTrashPage(index).deletionList[0],
        affectedArchiveCount: 1,
        selectedArchiveList: [
            {
                archive: {
                    id: `book-${index}`,
                    name: `Book ${index}`,
                    type: "WORK",
                    status: "DELETED",
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    publishedDate: null,
                    description: null,
                    deletedAt: "2026-01-02T00:00:00Z",
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    }));
    const getTrash = vi.fn().mockResolvedValue({
        ...page,
        deletionList,
        pagination: { ...page.pagination, totalPage: 1, hasNextPage: false },
    });
    TestBed.configureTestingModule({
        providers: [
            SelectionStore,
            provideTanStackQuery(
                () =>
                    new QueryClient({
                        defaultOptions: { queries: { retry: false } },
                    }),
            ),
            {
                provide: DefaultService,
                useValue: { postApiV1ArchiveTrashQuery: getTrash },
            },
        ],
    });
    const fixture = TestBed.createComponent(ArchiveTrashComponent);
    const host: HTMLElement = fixture.nativeElement;
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelectorAll("article")).toHaveLength(2);
    });
    const [first, second] = host.querySelectorAll("article");
    const doubleClick = (target: HTMLElement) => {
        target.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
        fixture.detectChanges();
    };
    return {
        fixture,
        first,
        second,
        doubleClick,
        deletionList,
        store: TestBed.inject(SelectionStore),
    };
}

it("selects deletion ids independently, reflects external clearing and prevents expansion in selection mode", async () => {
    const { fixture, first, second, doubleClick, store, deletionList } =
        await renderDeletions();
    fixture.componentRef.setInput("selectionMode", true);
    fixture.detectChanges();
    first.click();
    second.click();
    doubleClick(first);
    expect(store.selectedIdList()).toEqual(deletionList.map((item) => item.id));
    expect(first.querySelector("button")).toBeNull();
    expect(first.querySelector('[aria-label="已選取"]')).not.toBeNull();

    first.click();
    fixture.detectChanges();
    expect(store.singleSelectedId()).toBe(deletionList[1].id);
    expect(first.querySelector('[aria-label="已選取"]')).toBeNull();
    expect(second.querySelector('[aria-label="已選取"]')).not.toBeNull();
    store.clearSelection();
    fixture.detectChanges();
    expect(second.querySelector('[aria-label="已選取"]')).toBeNull();
});

it("expands one deletion at a time and routes nested archive clicks without reopening the deletion", async () => {
    const { fixture, first, second, doubleClick, deletionList } =
        await renderDeletions();
    const open = vi.fn();
    const navigate = vi.fn();
    const deletion = vi.fn();
    fixture.componentInstance.archiveOpen.subscribe(open);
    fixture.componentInstance.archiveDoubleClick.subscribe(navigate);
    fixture.componentInstance.deletionOpen.subscribe(deletion);
    first.click();
    doubleClick(first);
    expect(first.querySelector("button")?.textContent).toContain("Book 1");
    doubleClick(second);
    expect(first.querySelector("button")).toBeNull();

    const child = second.querySelector("button");
    if (!child) throw new Error("Missing nested archive");
    child.click();
    doubleClick(child);
    expect(open).toHaveBeenCalledExactlyOnceWith({
        deletionId: deletionList[1].id,
        archiveId: "book-2",
    });
    expect(navigate).toHaveBeenCalledExactlyOnceWith("book-2");
    expect(deletion).toHaveBeenCalledExactlyOnceWith(deletionList[0].id);

    fixture.componentRef.setInput("selectionMode", true);
    fixture.detectChanges();
    child.click();
    doubleClick(child);
    expect(open).toHaveBeenCalledOnce();
    expect(navigate).toHaveBeenCalledOnce();
});

it("protects trash entries from collection Delete and dismisses only the selection", async () => {
    const { fixture, deletionList } = await renderDeletions();
    const selection = TestBed.inject(SelectionStore);
    selection.select(deletionList[0].id);
    fixture.detectChanges();
    const remove = new KeyboardEvent("keydown", { key: "Delete", cancelable: true });
    document.dispatchEvent(remove);
    expect(remove.defaultPrevented).toBe(false);
    expect(selection.hasSelection()).toBe(true);
    document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
    expect(selection.hasSelection()).toBe(false);
});
