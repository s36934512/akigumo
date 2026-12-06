import { Component, computed, inject } from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router } from "@angular/router";
import { map } from "rxjs";

import { ArchiveDetailComponent } from "#app/widgets/archive-detail";
import { ArchiveCollectionComponent } from "#app/widgets/archive-collection";

@Component({
    selector: "page-archive-detail",
    standalone: true,
    imports: [ArchiveDetailComponent, ArchiveCollectionComponent],
    templateUrl: "./archive-detail-page.component.html",
    styleUrl: "./archive-detail-page.component.scss",
})
export class ArchiveDetailPageComponent {
    private readonly activatedRoute = inject(ActivatedRoute);
    private readonly router = inject(Router);

    readonly archiveId = toSignal(
        this.activatedRoute.paramMap.pipe(
            map((params) => params.get("archiveId")),
        ),
        {
            initialValue:
                this.activatedRoute.snapshot.paramMap.get("archiveId"),
        },
    );

    readonly requiredArchiveId = computed(() => {
        const archiveId = this.archiveId();

        if (!archiveId) {
            throw new Error("Missing archiveId route parameter");
        }

        return archiveId;
    });

    protected onBack(): void {
        void this.router.navigate(["/explorer"]);
    }
}
