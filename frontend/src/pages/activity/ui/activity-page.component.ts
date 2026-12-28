import { DatePipe } from "@angular/common";
import { Component, computed, inject, linkedSignal, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { injectQuery } from "@tanstack/angular-query";
import { PostApiV1ActivityImpressionsListBodySource as sourceLabelKeys } from "#app/shared/api/model";
import { z } from "zod";
import {
    ActivityApi,
    type ActivitySource,
    ArchiveImpressionDirective,
    type ViewingPosition,
} from "#app/entities/activity";

const sourceLabel = {
    EXPLORER: "檔案總管",
    SEARCH: "搜尋",
    RANDOM_RECOMMENDATION: "隨機推薦",
    ONTOLOGY: "概念",
    CONTINUE_WATCHING: "繼續觀看",
    VIEWING_HISTORY: "觀看紀錄",
} satisfies Record<ActivitySource, string>;

function describePosition(item: ViewingPosition) {
    if (item.pageIndex != null) return `第 ${item.pageIndex + 1} 頁`;
    if (item.positionMs != null) {
        const seconds = Math.floor(item.positionMs / 1000);
        return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
            .map((value) => String(value).padStart(2, "0"))
            .join(":");
    }
    return `檔案 ${item.fileId}`;
}

@Component({
    selector: "page-activity",
    imports: [DatePipe, RouterLink, ArchiveImpressionDirective],
    templateUrl: "./activity-page.component.html",
    styles: [
        `
            input,
            select,
            button,
            nav a {
                border: 1px solid #94a3b8;
                border-radius: 0.5rem;
                padding: 0.5rem 0.8rem;
            }
            nav a[aria-current] {
                background: #115e59;
                color: white;
            }
            button:disabled {
                color: #64748b;
            }
            button:enabled {
                cursor: pointer;
            }
        `,
    ],
})
export class ActivityPageComponent {
    private readonly api = inject(ActivityApi);
    private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
    protected readonly tabList = [
        ["continue", "繼續觀看"],
        ["history", "觀看紀錄"],
        ["impressions", "曝光紀錄"],
    ] as const;
    protected readonly tab = computed(
        () => this.tabList.find(([tab]) => tab === this.params().get("tab"))?.[0] ?? "continue",
    );
    protected readonly sourceList = Object.entries(sourceLabel);
    protected readonly source = signal<ActivitySource | undefined>(undefined);
    protected readonly filterId = linkedSignal(() => this.params().get("archiveId") ?? "");
    protected readonly invalid = signal(false);
    protected readonly filter = computed(() => ({
        tab: this.tab(),
        archiveId: this.filterId() || undefined,
        source: this.tab() === "impressions" ? this.source() : undefined,
    }));
    protected readonly offsetList = linkedSignal(() => {
        this.filter();
        return [0];
    });
    protected readonly page = injectQuery(() => {
        const { archiveId, tab, source } = this.filter();
        const input = { archiveId, limit: 30, offset: this.offsetList().at(-1) ?? 0 };
        return {
            queryKey: ["activity", tab, input, source],
            queryFn: async () => {
                if (tab === "impressions") {
                    const result = await this.api.impressions({ ...input, source });
                    return {
                        next: result.nextOffset,
                        list: result.itemList.map((item) => ({
                            ...item,
                            key: item.id,
                            time: item.occurredAt,
                            description: sourceLabel[item.source],
                            status: "",
                        })),
                    };
                }
                if (tab === "history") {
                    const result = await this.api.history(input);
                    return {
                        next: result.nextOffset,
                        list: result.itemList.map((item) => ({
                            ...item,
                            key: item.id,
                            time: item.lastActiveAt,
                            description: describePosition(item),
                            status: item.source ? sourceLabel[item.source] : "",
                        })),
                    };
                }
                const result = await this.api.progress(input);
                return {
                    next: result.nextOffset,
                    list: result.itemList.map((item) => ({
                        ...item,
                        key: item.archiveId,
                        time: item.lastViewedAt,
                        description: describePosition(item),
                        status: item.completed ? "已完成" : "未完成",
                    })),
                };
            },
            staleTime: 0,
        };
    });

    protected applyFilter(id: string) {
        const value = id.trim();
        this.invalid.set(!!value && !z.uuid().safeParse(value).success);
        if (!this.invalid()) this.filterId.set(value);
    }
    protected changeSource(value: string) {
        this.source.set(z.enum(sourceLabelKeys).safeParse(value).data);
    }
    protected previous() {
        this.offsetList.update((list) => list.slice(0, -1));
    }
    protected next(offset: number) {
        this.offsetList.update((list) => [...list, offset]);
    }
}
