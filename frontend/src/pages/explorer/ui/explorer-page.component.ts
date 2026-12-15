import { Component, inject, signal } from "@angular/core";
import { Router } from "@angular/router";

import {
    DetailPanelComponent,
    type DetailPanelMode,
} from "#app/shared/ui/detail-panel";
import { ArchiveCollectionComponent } from "#app/widgets/archive-collection";
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail";

@Component({
    selector: "page-explorer",
    imports: [
        ArchiveCollectionComponent,
        ArchiveDetailPanelComponent,
        DetailPanelComponent,
    ],
    templateUrl: "./explorer-page.component.html",
    styleUrl: "./explorer-page.component.scss",
})
export class ExplorerPageComponent {
    private readonly router = inject(Router);

    protected readonly openedArchiveId = signal<string | null>(null);
    protected readonly detailPanelMode = signal<DetailPanelMode>("inline");

    protected onArchiveDoubleClick(archiveId: string): void {
        void this.router.navigate(["/archive", archiveId]);
    }
}
