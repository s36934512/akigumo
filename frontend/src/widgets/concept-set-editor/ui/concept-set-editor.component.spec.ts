import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api";
import { SseBrokerService, type SseHandler } from "#app/shared/services/sse-broker.service";
import { ConceptSetEditorComponent } from "./concept-set-editor.component";
import { ConceptVennViewComponent } from "./concept-venn-view/concept-venn-view.component";

const [first, second, a, b, c, d, workflowId] = Array.from(
    { length: 7 },
    (_, index) => "00000000-0000-4000-8000-00000000000" + index,
);
const date = "2026-01-01T00:00:00Z";
const base = { createdAt: date, updatedAt: date, deletedAt: null, description: null };
function detail(id: string, member: boolean) {
    return {
        archive: {
            ...base,
            id,
            name: id,
            type: "FILE_CONTAINER",
            status: "ACTIVE",
            publishedDate: null,
        },
        currentFileId: null,
        conceptList: [
            {
                type: member ? null : "pair",
                concept: {
                    ...base,
                    id: a,
                    name: "Cloud",
                    version: 1,
                    verifiedAt: null,
                    verifiedBy: null,
                },
            },
        ],
    };
}
async function renderEditor(
    detailList = [detail(second, false), detail(first, true)],
    archiveIdList = [first, second],
) {
    const client = new QueryClient();
    const close = vi.fn();
    const patch = vi.fn().mockResolvedValue({ workflowId });
    const status = vi.fn().mockResolvedValue({ status: "SUCCESS" });
    const handlerList: SseHandler[] = [];
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => client),
            { provide: DynamicDialogRef, useValue: { close } },
            {
                provide: SseBrokerService,
                useValue: {
                    listen: vi.fn(),
                    registerHandler: (_: string, type: string, fn: SseHandler) => {
                        if (type === "GRAPH_CHANGED") handlerList.push(fn);
                        return () => {};
                    },
                },
            },
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveIdBatch: async () => detailList,
                    postApiV1OntologyQuery: async () => ({
                        conceptList: [],
                        pagination: {
                            page: 1,
                            pageSize: 30,
                            total: 0,
                            totalPage: 0,
                            hasNextPage: false,
                        },
                    }),
                    patchApiV1ArchiveConceptBatch: patch,
                    getApiV1ArchiveConceptBatchWorkflowId: status,
                },
            },
        ],
    });
    const fixture = TestBed.createComponent(ConceptSetEditorComponent);
    const editor = fixture.componentInstance;
    fixture.componentRef.setInput("archiveIdList", archiveIdList);
    fixture.detectChanges();
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(editor.loadState()).not.toBe("loading");
    });
    const store = editor.store;
    const host: HTMLElement = fixture.nativeElement;
    const click = (selector: string) => {
        const button = host.querySelector<HTMLButtonElement>(selector);
        if (!button || button.disabled) throw Error("No enabled button " + selector);
        button.click();
        fixture.detectChanges();
    };
    return { client, fixture, store, editor, host, click, close, patch, status, handlerList };
}

it("blocks partial snapshots and empty submissions", async () => {
    const { editor, host, patch } = await renderEditor([detail(first, true)]);
    expect(host.textContent).toContain("無法完整載入");
    editor.preview.set(true);
    await editor.applyChanges();
    expect(patch).not.toHaveBeenCalled();
});

it("shares the matrix selection and draft with all eight Venn targets and preserves hidden edits", async () => {
    const { store, fixture, host, click, patch } = await renderEditor();
    expect(store.archiveIdList()).toEqual([first, second]);
    expect(store.original().get(second)?.has(a)).toBe(false);
    store.addConcept({ id: a, name: "Cloud" });
    store.setView("matrix");
    fixture.detectChanges();
    click("tbody td button");
    expect(store.summary().removed).toBe(1);
    click("tbody th button");
    click('[aria-label="批量新增 Cloud"]');
    expect(store.changeList()).toEqual([]);
    store.selection.select(second);
    fixture.detectChanges();
    expect(host.querySelector<HTMLInputElement>("thead input")?.indeterminate).toBe(true);
    click('[aria-label="批量新增 Cloud"]');
    click('[aria-label="批量移除 Cloud"]');
    expect(store.regionList()[0]).toEqual(new Set([first, second]));
    store.undo();
    expect(store.regionList()[1].size).toBe(2);
    store.addConcept({ id: b, name: "Wind" });
    store.addConcept({ id: c, name: "Snow" });
    store.setView("venn");
    fixture.detectChanges();
    expect(host.querySelectorAll("svg g[role=button]")).toHaveLength(8);
    const view: ConceptVennViewComponent = fixture.debugElement.query(
        By.directive(ConceptVennViewComponent),
    ).componentInstance;
    view.startDrag(second);
    expect(view.dragIdList()).toEqual([first, second]);
    store.applyRegion(view.dragIdList(), 6);
    expect(store.regionList()[7].size).toBe(2);
    store.undo();
    expect(store.regionList()[1].size).toBe(2);
    store.redo();
    store.addConcept({ id: d, name: "Rain" });
    store.setView("venn");
    expect(store.activeView()).toBe("matrix");
    store.removeConcept(c);
    expect(store.canUseVenn()).toBe(true);
    expect(store.activeView()).toBe("matrix");
    expect(store.summary().conceptMap.get(c)?.added).toBe(2);
    expect(store.selection.selectedCount()).toBe(2);
    store.revertConcept(c);
    expect(store.summary().conceptMap.has(c)).toBe(false);
    store.undo();
    store.addConcept({ id: c, name: "Snow" });
    expect(store.draft().get(first)?.has(c)).toBe(true);
    store.reset();
    expect(store.canUndo()).toBe(false);
    expect(store.canRedo()).toBe(false);
    expect(store.changeList()).toEqual([]);
    expect(patch).not.toHaveBeenCalled();
});

it("keeps column scope independent of filters and rendered rows, and confirms discards", async () => {
    const idList = Array.from({ length: 100 }, (_, index) => String(index));
    const { store, fixture, editor, host, click, close } = await renderEditor(
        idList.map((id) => detail(id, id === "99")),
        idList,
    );
    store.setView("matrix");
    store.addConcept({ id: a, name: "Cloud" });
    store.selection.select("99");
    fixture.detectChanges();
    expect(host.querySelectorAll("tbody th").length).toBeLessThan(100);
    function choose(label: string, value: string) {
        const select = host.querySelector<HTMLSelectElement>('select[aria-label="' + label + '"]')!;
        select.value = value;
        select.dispatchEvent(new Event("change"));
        fixture.detectChanges();
    }
    choose("關聯狀態", "excluded");
    click('[aria-label="批量移除 Cloud"]');
    expect(store.changeList().map((change) => change.archiveId)).toEqual(["99"]);
    store.undo();
    choose("欄位操作範圍", "all");
    click('[aria-label="批量新增 Cloud"]');
    expect(store.summary().added).toBe(99);
    expect(host.textContent).toContain("沒有符合條件");
    store.removeConcept(a);
    editor.preview.set(true);
    fixture.detectChanges();
    expect(host.textContent).toContain("已移出視圖，仍將提交");
    const confirm = vi
        .spyOn(window, "confirm")
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(true);
    editor.cancel();
    expect(close).not.toHaveBeenCalled();
    editor.cancel();
    expect(close).toHaveBeenCalledTimes(1);
    confirm.mockRestore();
});

it("retains failed drafts and resumes the accepted workflow without resubmitting", async () => {
    const { editor, store, client, patch, status, close, handlerList } = await renderEditor();
    const detailKey = ["archive", "detail", first];
    const relatedKey = ["concept", "relationship", a];
    const unrelatedKey = ["archive", "detail", second];
    const countKey = ["archive", "collection", { include: { conceptCount: true } }];
    for (const key of [detailKey, relatedKey, unrelatedKey, countKey]) client.setQueryData(key, 1);
    editor.preview.set(true);
    await editor.applyChanges();
    expect(patch).not.toHaveBeenCalled();
    store.addConcept({ id: a, name: "Cloud" });
    store.setMembership([first], a, false);
    patch.mockRejectedValueOnce(new Error("network"));
    await editor.applyChanges();
    expect(store.submission()).toBe("failed");
    status.mockResolvedValueOnce({ status: "FAILED" });
    await editor.applyChanges();
    expect(store.workflowId()).toBeNull();
    expect(store.summary().removed).toBe(1);
    status.mockResolvedValueOnce({ status: "PENDING" }).mockRejectedValueOnce(new Error("offline"));
    const pending = editor.applyChanges();
    await vi.waitFor(() => expect(store.submission()).toBe("pending"));
    store.reset();
    expect(store.summary().removed).toBe(1);
    expect(close).not.toHaveBeenCalled();
    await pending;
    expect(store.submission()).toBe("unknown");
    expect(client.getQueryState(detailKey)?.isInvalidated).toBe(false);
    expect(patch).toHaveBeenLastCalledWith({
        changeList: [{ archiveId: first, addConceptIdList: [], removeConceptIdList: [a] }],
    });
    await editor.applyChanges();
    expect(patch).toHaveBeenCalledTimes(3);
    expect(status).toHaveBeenLastCalledWith(workflowId);
    expect(close).toHaveBeenCalledWith({ submitted: true });
    for (const key of [detailKey, relatedKey, countKey])
        expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    expect(client.getQueryState(unrelatedKey)?.isInvalidated).toBe(false);
    client.setQueryData(detailKey, 2);
    for (const handler of handlerList)
        handler(
            { association: { workflowId, archiveIdList: [first], conceptIdList: [a] } },
            { notifyId: "1", timestamp: 1 },
        );
    expect(client.getQueryState(detailKey)?.isInvalidated).toBe(false);
});
