import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { MessageService } from "@openng/optimus-ui/api";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { getArchiveIconPath } from "#app/entities/archive";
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
    const requestParents = vi.fn().mockResolvedValue({ parentList: [] });
    const open = vi.fn();
    const closed = vi.fn();
    TestBed.configureTestingModule({
        providers: [
            provideRouter([
                { path: "explorer", children: [] },
                { path: "archive/:archiveId", children: [] },
            ]),
            provideTanStackQuery(
                () =>
                    new QueryClient({
                        defaultOptions: { queries: { retry: false } },
                    }),
            ),
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveId: request,
                    postApiV1ArchiveParents: requestParents,
                },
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
    return { fixture, host, open, closed, request, requestParents, click };
}

const series = {
    type: "ARCHIVE",
    archiveId: "11111111-1111-4111-8111-111111111111",
    name: "Series A",
    archiveType: "SERIES",
};

it("requires an explicit placement even when the parents query finds ROOT and an Archive", async () => {
    const { fixture, host, request, requestParents, click, open } =
        renderPanel();
    request.mockResolvedValue([createDetail("a")]);
    requestParents.mockResolvedValue({
        parentList: [{ type: "ROOT" }, series],
    });
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelectorAll("nav a")).toHaveLength(2);
    });
    expect(host.textContent).not.toContain("刪除");
    expect(host.querySelector("feature-reorder-archive")).toBeNull();
    click("新增 Concept");
    expect(open).toHaveBeenCalledExactlyOnceWith(
        AddArchiveConceptDialogComponent,
        expect.objectContaining({ inputValues: { archiveId: "a" } }),
    );

    fixture.componentRef.setInput("parent", { type: "ROOT" });
    fixture.detectChanges();
    click("刪除");
    expect(open).toHaveBeenLastCalledWith(
        DeleteArchiveDialogComponent,
        expect.objectContaining({
            inputValues: { parent: { type: "ROOT" }, archiveIdList: ["a"] },
        }),
    );
    fixture.componentRef.setInput("parent", undefined);
    fixture.detectChanges();
    expect(host.textContent).not.toContain("刪除");
    expect(request).toHaveBeenCalledExactlyOnceWith({ archiveId: "a" });
});

it("shows ROOT and direct Archive links with their own icons and navigates to each parent", async () => {
    const { fixture, host, request, requestParents, closed } = renderPanel();
    request.mockResolvedValue([createDetail("a")]);
    requestParents.mockResolvedValue({
        parentList: [{ type: "ROOT" }, series],
    });
    const router = TestBed.inject(Router);
    const links = () =>
        host.querySelectorAll<HTMLAnchorElement>('nav[aria-label="Parents"] a');
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(links()).toHaveLength(2);
    });
    expect(requestParents).toHaveBeenCalledExactlyOnceWith({ archiveId: "a" });
    const [rootLink, seriesLink] = links();
    expect(rootLink.textContent?.trim()).toBe("ROOT");
    expect(rootLink.querySelector(".pi-home")).not.toBeNull();
    expect(seriesLink.textContent).toContain(series.name);
    expect(seriesLink.textContent).toContain(series.archiveType);
    expect(seriesLink.querySelector("path")?.getAttribute("d")).toBe(
        getArchiveIconPath("SERIES"),
    );
    seriesLink.click();
    await vi.waitFor(() =>
        expect(router.url).toBe(`/archive/${series.archiveId}`),
    );
    rootLink.click();
    await vi.waitFor(() => expect(router.url).toBe("/explorer"));
    expect(closed).toHaveBeenCalledOnce();
});

it("keeps details visible while parents load, fail and retry to an empty list", async () => {
    const { fixture, host, request, requestParents, click } = renderPanel();
    request.mockResolvedValue([createDetail("a")]);
    let rejectRequest!: (error: Error) => void;
    requestParents.mockReturnValueOnce(
        new Promise((_, reject) => {
            rejectRequest = reject;
        }),
    );
    const checkPanel = (message: string) =>
        vi.waitFor(() => {
            fixture.detectChanges();
            expect(host.querySelector("h2")?.textContent).toContain("Book a");
            expect(host.querySelector("nav")?.textContent).toContain(message);
        });

    await checkPanel("載入上層 Archive 中");
    rejectRequest(new Error("offline"));
    await checkPanel("無法載入上層 Archive");
    click("重試");
    await checkPanel("沒有上層 Archive");
    expect(requestParents).toHaveBeenCalledTimes(2);
    expect(request).toHaveBeenCalledOnce();
});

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
        expect(host.querySelector("h2[sharedOverflowText]")?.textContent?.trim()).toBe("Book a");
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
    const { fixture, request, requestParents, host, click, open } =
        renderPanel();
    let resolveParents!: (value: unknown) => void;
    requestParents
        .mockReturnValueOnce(
            new Promise((resolve) => {
                resolveParents = resolve;
            }),
        )
        .mockResolvedValueOnce({ parentList: [series] });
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
    resolveParents({ parentList: [{ type: "ROOT" }] });
    await vi.waitFor(() =>
        expect(TestBed.inject(QueryClient).isFetching()).toBe(0),
    );
    fixture.detectChanges();
    expect(host.querySelector("h2")?.textContent).toContain("Book b");
    expect(requestParents.mock.calls).toEqual([
        [{ archiveId: "a" }],
        [{ archiveId: "b" }],
    ]);
    expect(host.querySelector("nav")?.textContent).toContain(series.name);
    expect(host.querySelector("nav")?.textContent).not.toContain("ROOT");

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

it("keeps deleted archives visible when opened from Trash", async () => {
    const { fixture, request, host, closed } = renderPanel();
    const detail = createDetail("a");
    request.mockResolvedValue([{
        ...detail,
        archive: { ...detail.archive, status: "DELETED", deletedAt: detail.archive.updatedAt },
    }]);
    fixture.componentRef.setInput("allowDeleted", true);
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelector("h2")?.textContent).toContain("Book a");
    });
    expect(closed).not.toHaveBeenCalled();
});
