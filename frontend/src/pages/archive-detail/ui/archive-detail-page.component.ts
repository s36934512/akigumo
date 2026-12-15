import { Component, inject } from "@angular/core";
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
