import { TestBed } from "@angular/core/testing";
import { MessageService } from "@openng/optimus-ui/api";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { AddArchiveConceptDialogComponent } from "#app/features/add-archive-concept";
import { AddArchiveConceptPairDialogComponent } from "#app/features/add-archive-concept-pair";
import { DeleteArchiveDialogComponent } from "#app/features/delete-archive";
import { DefaultService } from "#app/shared/api";
import { ArchiveDetailPanelComponent } from "./archive-detail-panel.component";

function createDetail(id: string) {
    const date = "2026-01-01T00:00:00Z";
    const concept = {
        id: "tag",
        name: "Genre",
        description: null,
        version: 1,
        createdAt: date,
        updatedAt: date,
        deletedAt: null,
        verifiedAt: null,
        verifiedBy: null,
    };
    return {
        archive: {
            id,
            name: `Book ${id}`,
            type: "WORK",
            status: "ACTIVE",
            description: null,
            publishedDate: null,
            createdAt: date,
            updatedAt: date,
            deletedAt: null,
        },
        currentFileId: null,
        conceptList: [
            { concept, type: null },
            {
                concept: { ...concept, id: "other", name: "Writer" },
                type: "author",
            },
        ],
    };
}

function renderPanel() {
    const request = vi.fn();
    const open = vi.fn();
    const closed = vi.fn();
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(
                () =>
                    new QueryClient({
                        defaultOptions: { queries: { retry: false } },
                    }),
            ),
            {
                provide: DefaultService,
                useValue: { postApiV1ArchiveId: request },
            },
        ],
    });
    TestBed.overrideComponent(ArchiveDetailPanelComponent, {
        set: {
            providers: [
                MessageService,
                { provide: DialogService, useValue: { open } },
            ],
        },
    });
    const fixture = TestBed.createComponent(ArchiveDetailPanelComponent);
    fixture.componentRef.setInput("archiveId", "a");
    fixture.componentInstance.closed.subscribe(closed);
    const host: HTMLElement = fixture.nativeElement;
    const click = (label: string) => {
        const button = Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim() === label ||
                item.getAttribute("aria-label") === label,
        );
        if (!button) throw new Error(`Missing button ${label}`);
        button.click();
    };
    return { fixture, host, open, closed, request, click };
}

it("recovers from a detail failure, permits removing only direct associations and emits close", async () => {
    const { fixture, request, host, closed, click } = renderPanel();
    request
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce([createDetail("a")]);
    fixture.detectChanges();
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.textContent).toContain("無法載入 Archive 詳細資料");
    });

    click("重試");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelector("h2")?.textContent?.trim()).toBe("Book a");
    });
    expect(request.mock.calls).toEqual([
        [{ archiveId: "a" }],
        [{ archiveId: "a" }],
    ]);
    const rowList = host.querySelectorAll("li");
    expect(rowList).toHaveLength(2);
    expect(
        rowList[0].querySelector("feature-remove-archive-concept"),
    ).not.toBeNull();
    expect(
        rowList[1].querySelector("feature-remove-archive-concept"),
    ).toBeNull();
    click("關閉詳細資訊");
    expect(closed).toHaveBeenCalledOnce();
});

it("keeps the latest archive and parent in every dialog when a prior response arrives late", async () => {
    const { fixture, request, host, click, open } = renderPanel();
    let resolveFirst!: (value: unknown) => void;
    request
        .mockReturnValueOnce(
            new Promise((resolve) => {
                resolveFirst = resolve;
            }),
        )
        .mockResolvedValueOnce([createDetail("b")]);
    fixture.detectChanges();
    expect(request).toHaveBeenCalledWith({ archiveId: "a" });
    const parent = { type: "ARCHIVE", archiveId: "parent" };
    fixture.componentRef.setInput("archiveId", "b");
    fixture.componentRef.setInput("parent", parent);
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelector("h2")?.textContent).toContain("Book b");
    });
    resolveFirst([createDetail("a")]);
    await vi.waitFor(() =>
        expect(TestBed.inject(QueryClient).isFetching()).toBe(0),
    );
    fixture.detectChanges();
    expect(host.querySelector("h2")?.textContent).toContain("Book b");

    click("新增 Concept");
    click("新增 Concept Pair");
    click("刪除");
    expect(
        open.mock.calls.map(([component, options]) => [
            component,
            options.inputValues,
        ]),
    ).toEqual([
        [AddArchiveConceptDialogComponent, { archiveId: "b" }],
        [AddArchiveConceptPairDialogComponent, { archiveId: "b" }],
        [DeleteArchiveDialogComponent, { parent, archiveIdList: ["b"] }],
    ]);
});
