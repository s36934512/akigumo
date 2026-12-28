import { Location } from "@angular/common";
import { z } from "zod";
import { PostApiV1ActivityImpressionsListBodySource } from "#app/shared/api/model";
import { Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute } from "@angular/router";
import { map } from "rxjs";

import { NavigationHistoryService } from "#app/shared/services/navigation-history.service";
import { ArchiveCollectionComponent } from "#app/widgets/archive-collection";
import { ArchiveDetailComponent } from "#app/widgets/archive-detail";

@Component({
    selector: "page-archive-detail",
    imports: [ArchiveDetailComponent, ArchiveCollectionComponent],
    templateUrl: "./archive-detail-page.component.html",
    styleUrl: "./archive-detail-page.component.scss",
})
export class ArchiveDetailPageComponent {
    private readonly activatedRoute = inject(ActivatedRoute);
    private readonly navigationHistory = inject(NavigationHistoryService);

    protected readonly params = toSignal(this.activatedRoute.queryParamMap, { requireSync: true });
    private readonly location = inject(Location);
    protected readonly source = computed(() => {
        this.archiveId();
        const state = this.location.getState();
        const value =
            this.params().get("source") ??
            (state && typeof state === "object" && "activitySource" in state
                ? state.activitySource
                : undefined);
        return (
            z.enum(PostApiV1ActivityImpressionsListBodySource).safeParse(value).data ?? "EXPLORER"
        );
    });

    protected readonly archiveId = toSignal(
        this.activatedRoute.paramMap.pipe(
            map((params) => {
                const id = params.get("archiveId");
                if (!id) throw new Error("Missing archiveId route parameter");
                return id;
            }),
        ),
        { requireSync: true },
    );

    protected onBack(): void {
        this.navigationHistory.goBack("/explorer");
    }
}
