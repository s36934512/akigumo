import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DefaultService } from "#app/shared/api";
import type {
    GetApiV1StatisticsOverview200,
    PostApiV1ArchiveId200Item,
    PostApiV1ArchiveIdBody,
    PostApiV1ArchiveQuery200,
    PostApiV1ArchiveQueryBody,
} from "#app/shared/api/model";

import { routes } from "./app.routes";

const firstId = "00000000-0000-4000-8000-000000000001";
const secondId = "00000000-0000-4000-8000-000000000002";

function configureRoutes() {
    const getArchive = vi.fn(
        async ({
            archiveId,
        }: PostApiV1ArchiveIdBody): Promise<PostApiV1ArchiveId200Item[]> => [
            {
                archive: {
                    id: archiveId,
                    name: archiveId === firstId ? "Book A" : "Book B",
                    type: "WORK",
                    status: "ACTIVE",
                    description: null,
                    publishedDate: null,
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    deletedAt: null,
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    );
    const queryArchive = vi
        .fn<
            (
                body: PostApiV1ArchiveQueryBody,
            ) => Promise<PostApiV1ArchiveQuery200>
        >()
        .mockResolvedValue({
            type: "LIST_ARCHIVE",
            data: {
                archiveList: [],
                pagination: {
                    total: 0,
                    pageSize: 30,
                    previousCursor: null,
                    nextCursor: null,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            },
        });
    const getOverview = vi
        .fn<() => Promise<GetApiV1StatisticsOverview200>>()
        .mockResolvedValue({
            archive: { total: 0, deleted: 0, byType: [], byStatus: [] },
            file: { total: 0, deleted: 0, totalSize: "0", byMimeType: [] },
            concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
        });

    TestBed.configureTestingModule({
        providers: [
            provideRouter(routes),
            provideTanStackQuery(
                () =>
                    new QueryClient({
                        defaultOptions: { queries: { retry: false } },
                    }),
            ),
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveId: getArchive,
                    postApiV1ArchiveQuery: queryArchive,
                    getApiV1StatisticsOverview: getOverview,
                } satisfies Partial<Record<keyof DefaultService, unknown>>,
            },
        ],
    });
    return { getArchive, getOverview };
}

describe("application routes", { timeout: 30_000 }, () => {
    beforeEach(() => {
        // jsdom 沒有 Archive 詳細頁的 TabList 使用的 ResizeObserver。
        vi.stubGlobal(
            "ResizeObserver",
            class implements ResizeObserver {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it("redirects the root URL to the Explorer collection", async () => {
        configureRoutes();

        const harness = await RouterTestingHarness.create("/");

        expect(TestBed.inject(Router).url).toBe("/explorer");
        expect(
            harness.routeNativeElement?.querySelector(
                "page-explorer widget-archive-collection",
            ),
        ).toBeInstanceOf(HTMLElement);
    });

    it("updates the request and displayed archive when only archiveId changes", async () => {
        const { getArchive } = configureRoutes();
        const harness = await RouterTestingHarness.create(
            `/archive/${firstId}`,
        );
        const waitForTitle = (title: string) =>
            vi.waitFor(() => {
                harness.detectChanges();
                expect(
                    harness.routeNativeElement
                        ?.querySelector("widget-archive-detail h1")
                        ?.textContent?.trim(),
                ).toBe(title);
            });
        await waitForTitle("Book A");

        await harness.navigateByUrl(`/archive/${secondId}`);

        await waitForTitle("Book B");
        expect(getArchive.mock.calls).toEqual([
            [{ archiveId: firstId }],
            [{ archiveId: secondId }],
        ]);
    });

    it("requests the overview exactly once on first entering the statistics page", async () => {
        const { getOverview } = configureRoutes();
        const harness = await RouterTestingHarness.create("/explorer");
        await harness.navigateByUrl(`/archive/${firstId}`);
        expect(getOverview).not.toHaveBeenCalled();

        await harness.navigateByUrl("/statistics");

        await vi.waitFor(() => {
            harness.detectChanges();
            expect(
                harness.routeNativeElement?.querySelector("page-statistics h2"),
            ).toBeInstanceOf(HTMLElement);
        });
        expect(getOverview).toHaveBeenCalledTimes(1);
    });
});
