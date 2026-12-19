import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DefaultService } from "#app/shared/api";
import type { GetApiV1StatisticsOverview200 } from "#app/shared/api/model";

import { StatisticsPageComponent } from "./statistics-page.component";

async function renderStatistics(
    archive: GetApiV1StatisticsOverview200["archive"] = {
        total: 0,
        deleted: 0,
        byType: [],
        byStatus: [],
    },
) {
    const overview = {
        archive,
        file: {
            total: 2,
            deleted: 0,
            totalSize: "1536",
            byMimeType: [
                { mimeType: "image/png", count: 1, size: "1024" },
                { mimeType: "image/jpeg", count: 1, size: "512" },
            ],
        },
        concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
    } satisfies GetApiV1StatisticsOverview200;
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
                useValue: { getApiV1StatisticsOverview: async () => overview },
            },
        ],
    });
    const fixture = TestBed.createComponent(StatisticsPageComponent);
    const host: HTMLElement = fixture.nativeElement;
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(fixture.componentInstance.overview.isSuccess()).toBe(true);
    });
    return host;
}

// 各區塊可能同時出現相同的數字。先定位標題，再取指定標籤旁的值。
function getMetric(host: HTMLElement, heading: string, label: string) {
    const section = Array.from(host.querySelectorAll("h2"))
        .find((item) => item.textContent?.trim() === heading)
        ?.closest("section");
    if (!section) throw new Error(`Missing statistics section: ${heading}`);
    const value = Array.from(section.querySelectorAll("p, span")).find(
        (item) => item.textContent?.trim() === label,
    )?.nextElementSibling;
    if (!value) throw new Error(`Missing metric: ${heading} / ${label}`);
    return value.textContent?.trim().replace(/\s+/g, " ");
}

describe("StatisticsPageComponent", () => {
    it("formats the combined size under File total capacity", async () => {
        const host = await renderStatistics();

        expect(getMetric(host, "File", "總容量")).toBe("1.5 KB");
    });

    describe("Archive type distribution", () => {
        it("shows zero percent for WORK when there are no archives", async () => {
            const host = await renderStatistics({
                total: 0,
                deleted: 0,
                byType: [{ type: "WORK", count: 0 }],
                byStatus: [],
            });

            expect(getMetric(host, "Archive 類型分布", "WORK")).toBe("0 (0%)");
        });

        it("rounds each type's share of the archive total and keeps it with the correct label", async () => {
            const host = await renderStatistics({
                total: 3,
                deleted: 0,
                byType: [
                    { type: "SERIES", count: 2 },
                    { type: "WORK", count: 1 },
                ],
                byStatus: [],
            });

            expect(getMetric(host, "Archive 類型分布", "WORK")).toBe("1 (33%)");
            expect(getMetric(host, "Archive 類型分布", "SERIES")).toBe(
                "2 (67%)",
            );
        });
    });
});
