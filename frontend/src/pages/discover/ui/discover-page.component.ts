import { v4 as createUuid } from "uuid";
import { Component, computed, inject, linkedSignal, signal } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router, RouterLink } from "@angular/router";
import { z } from "zod";
import { ArchiveImpressionDirective } from "#app/entities/activity";
import { ArchiveCardComponent } from "#app/entities/archive";
import { OverlayCoordinatorService } from "#app/shared/ui/overlay-panel";
import { DetailPanelComponent } from "#app/shared/ui/detail-panel";
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail";
import { RecommendationApi, type RecommendationInput } from "../api/recommendation.api";

@Component({
    selector: "page-discover",
    imports: [
        ArchiveCardComponent,
        ArchiveImpressionDirective,
        RouterLink,
        DetailPanelComponent,
        ArchiveDetailPanelComponent,
    ],
    providers: [OverlayCoordinatorService],
    templateUrl: "./discover-page.component.html",
    styles: [
        `
            input,
            select,
            button {
                border: 1px solid #94a3b8;
                border-radius: 0.5rem;
                padding: 0.55rem 0.8rem;
            }
            label {
                display: grid;
                gap: 0.35rem;
            }
            button {
                cursor: pointer;
            }
            button:disabled {
                opacity: 0.65;
                cursor: wait;
            }
        `,
    ],
})
export class DiscoverPageComponent {
    private readonly api = inject(RecommendationApi);
    private readonly router = inject(Router);
    private readonly params = toSignal(inject(ActivatedRoute).queryParamMap, { requireSync: true });
    protected readonly modeList = [
        ["RANDOM", "完全隨機"],
        ["NEVER_IMPRESSED", "從未曝光"],
        ["NEVER_VIEWED", "從未觀看"],
        ["STALE_IMPRESSION", "長時間未曝光"],
        ["STALE_VIEW", "長時間未觀看"],
    ] as const;
    protected readonly scopeList = [
        ["ALL", "全部"],
        ["COLLECTION", "指定 Collection"],
        ["CONCEPT", "指定 Concept"],
    ] as const;
    protected readonly mode = signal<RecommendationInput["mode"]>("RANDOM");
    protected readonly scope = linkedSignal<RecommendationInput["scope"]["type"]>(() =>
        this.params().has("collectionId")
            ? "COLLECTION"
            : this.params().has("conceptId")
              ? "CONCEPT"
              : "ALL",
    );
    protected readonly scopeId = linkedSignal(
        () => this.params().get(this.scope() === "COLLECTION" ? "collectionId" : "conceptId") ?? "",
    );
    protected readonly limit = signal(12);
    protected readonly days = signal(30);
    protected readonly stale = computed(() => this.mode().startsWith("STALE"));
    protected readonly pending = signal(false);
    protected readonly error = signal("");
    protected readonly result = signal<
        Awaited<ReturnType<RecommendationApi["generate"]>> | undefined
    >(undefined);
    protected readonly context = signal("");
    protected readonly selectedId = signal("");

    protected async generate() {
        if (this.pending()) return;
        const type = this.scope(),
            id = this.scopeId().trim();
        if (type !== "ALL" && !z.uuid().safeParse(id).success) {
            this.error.set("請輸入有效的 UUID，也可以從集合選單或概念頁進入。");
            return;
        }
        this.pending.set(true);
        this.error.set("");
        this.selectedId.set("");
        try {
            const result = await this.api.generate({
                mode: this.mode(),
                scope: type === "ALL" ? { type } : { type, id },
                limit: this.limit(),
                days: this.stale() ? this.days() : 30,
            });
            this.context.set(createUuid());
            this.result.set(result);
        } catch {
            this.error.set("推薦失敗，請稍後重試。");
        } finally {
            this.pending.set(false);
        }
    }
    protected openArchive(id: string) {
        void this.router.navigate(["/archive", id], {
            queryParams: { source: "RANDOM_RECOMMENDATION" },
        });
    }
}
