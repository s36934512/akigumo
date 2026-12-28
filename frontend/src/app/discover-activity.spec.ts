import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api";
import { routes } from "./app.routes";

const id = "00000000-0000-4000-8000-000000000001";
const date = "2026-01-01T00:00:00Z";
const item = {
    archiveId: id,
    archiveName: "Book",
    fileId: id,
    available: true,
    completed: false,
    pageIndex: 4,
    positionMs: null,
    sessionId: id,
    firstViewedAt: date,
    lastViewedAt: date,
    startedAt: date,
};
function configure() {
    const archive = {
        id,
        name: "Book",
        description: null,
        type: "FILE_CONTAINER",
        createdAt: date,
        updatedAt: date,
    };
    const client = {
        postApiV1ArchiveId: vi.fn(async () => [
            {
                archive,
                currentFileId: id,
                currentFileFormat: { mimeType: "image/png", extensionCode: "png" },
                conceptList: [],
            },
        ]),
        postApiV1ArchiveQuery: vi.fn(async () => ({
            type: "LIST_ARCHIVE",
            data: {
                archiveList: [],
                pagination: {
                    total: 0,
                    pageSize: 30,
                    nextCursor: null,
                    previousCursor: null,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            },
        })),
        postApiV1RecommendationRandom: vi.fn(async () => ({ archiveList: [] })),
        postApiV1ActivityProgressList: vi.fn(async () => ({ itemList: [item], nextOffset: null })),
        postApiV1ActivityHistory: vi.fn(async () => ({ itemList: [], nextOffset: null })),
        postApiV1ActivityImpressionsList: vi.fn(async () => ({
            itemList: [
                {
                    id,
                    archiveId: id,
                    archiveName: "Book",
                    available: true,
                    sessionId: id,
                    source: "SEARCH",
                    context: "root",
                    occurredAt: date,
                },
            ],
            nextOffset: null,
        })),
        postApiV1ActivityImpressionsBatch: vi.fn(),
        postApiV1ActivityProgressSave: vi.fn(),
    };
    TestBed.configureTestingModule({
        providers: [
            provideRouter(routes),
            provideTanStackQuery(
                () => new QueryClient({ defaultOptions: { queries: { retry: false } } }),
            ),
            { provide: DefaultService, useValue: client },
        ],
    });
    return client;
}

it(
    "prefills Discover without fetching and requests a new sample only on submit",
    { timeout: 30000 },
    async () => {
        const client = configure();
        const harness = await RouterTestingHarness.create(`/discover?collectionId=${id}`);
        const host = harness.routeNativeElement;
        if (!host) throw new Error("Missing page");
        expect(host.querySelector("page-discover")).toBeTruthy();
        expect(client.postApiV1RecommendationRandom).not.toHaveBeenCalled();
        host.querySelector<HTMLButtonElement>("page-discover button[type=submit]")?.click();
        await vi.waitFor(() => {
            harness.detectChanges();
            expect(host.textContent).toContain("重新推薦");
        });
        expect(client.postApiV1RecommendationRandom).toHaveBeenCalledExactlyOnceWith({
            mode: "RANDOM",
            limit: 12,
            days: 30,
            scope: { type: "COLLECTION", id },
        });
        host.querySelector<HTMLButtonElement>("page-discover button[type=submit]")?.click();
        expect(client.postApiV1RecommendationRandom).toHaveBeenCalledTimes(2);
        expect(client.postApiV1ActivityImpressionsBatch).not.toHaveBeenCalled();
        expect(client.postApiV1ActivityProgressSave).not.toHaveBeenCalled();
    },
);

it(
    "switches Activity sections, preserves the filter, and leaves impression history passive",
    { timeout: 30000 },
    async () => {
        const client = configure();
        const harness = await RouterTestingHarness.create(`/activity?archiveId=${id}`);
        const host = harness.routeNativeElement;
        if (!host) throw new Error("Missing page");
        await vi.waitFor(() => {
            harness.detectChanges();
            expect(host.textContent).toContain("第 5 頁");
        });
        expect(host.querySelector('a[href*="resume=1"]')).toBeTruthy();
        host.querySelectorAll<HTMLAnchorElement>("page-activity nav a")[1].click();
        await vi.waitFor(() => {
            harness.detectChanges();
            expect(client.postApiV1ActivityHistory).toHaveBeenCalledWith(
                expect.objectContaining({ archiveId: id }),
            );
        });
        host.querySelectorAll<HTMLAnchorElement>("page-activity nav a")[2].click();
        await vi.waitFor(() => {
            harness.detectChanges();
            expect(host.querySelector("page-activity li")?.textContent).toContain("搜尋");
        });
        expect(client.postApiV1ActivityImpressionsList).toHaveBeenCalledWith(
            expect.objectContaining({ archiveId: id }),
        );
        expect(client.postApiV1ActivityImpressionsBatch).not.toHaveBeenCalled();
        expect(client.postApiV1ActivityProgressSave).not.toHaveBeenCalled();
    },
);

it(
    "only enters the reader and fetches a position for explicit continuation",
    { timeout: 30000 },
    async () => {
        vi.stubGlobal(
            "ResizeObserver",
            class {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
        try {
            const client = configure();
            const harness = await RouterTestingHarness.create(`/archive/${id}`);
            const host = harness.routeNativeElement;
            if (!host) throw new Error("Missing page");
            await vi.waitFor(() => {
                harness.detectChanges();
                expect(host.querySelector("widget-archive-detail h1")?.textContent).toContain(
                    "Book",
                );
            });
            expect(client.postApiV1ActivityProgressList).not.toHaveBeenCalled();
            expect(host.querySelector("feature-archive-reader")).toBeNull();
            await harness.navigateByUrl(`/archive/${id}?resume=1&source=CONTINUE_WATCHING`);
            await vi.waitFor(() => {
                harness.detectChanges();
                expect(host.querySelector("feature-archive-reader img")?.getAttribute("src")).toBe(
                    `/api/v1/raw/${id}`,
                );
            });
            expect(client.postApiV1ActivityProgressList).toHaveBeenCalledExactlyOnceWith({
                archiveId: id,
                limit: 1,
            });
            expect(client.postApiV1ActivityProgressSave).not.toHaveBeenCalled();
            host.querySelector("feature-archive-reader img")?.dispatchEvent(new Event("load"));
            expect(client.postApiV1ActivityProgressSave).toHaveBeenCalledExactlyOnceWith(
                expect.objectContaining({
                    archiveId: id,
                    fileId: id,
                    pageIndex: null,
                    positionMs: null,
                    source: "CONTINUE_WATCHING",
                }),
            );
        } finally {
            vi.unstubAllGlobals();
        }
    },
);
