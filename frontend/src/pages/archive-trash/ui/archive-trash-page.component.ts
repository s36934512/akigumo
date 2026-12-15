import { Component, inject, signal } from "@angular/core";
import { Router } from "@angular/router";

import { SelectionStore } from "#app/shared/model/selection-store";
import {
    DetailPanelComponent,
    type DetailPanelMode,
} from "#app/shared/ui/detail-panel";
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail";
import {
    ArchiveDeletionDetailPanelComponent,
    ArchiveTrashComponent,
} from "#app/widgets/archive-trash";

type TrashDetail =
    | { type: "archive"; archiveId: string }
    | { type: "deletion"; deletionId: string };

@Component({
    selector: "page-archive-trash",
    imports: [
        ArchiveTrashComponent,
        ArchiveDetailPanelComponent,
        ArchiveDeletionDetailPanelComponent,
        DetailPanelComponent,
    ],
    templateUrl: "./archive-trash-page.component.html",
    styleUrl: "./archive-trash-page.component.scss",
    providers: [SelectionStore],
})
export class ArchiveTrashPageComponent {
    private readonly router = inject(Router);

    protected readonly detail = signal<TrashDetail | null>(null);
    protected readonly detailPanelMode = signal<DetailPanelMode>("inline");

    protected onArchiveDoubleClick(archiveId: string): void {
        void this.router.navigate(["/archive", archiveId]);
    }
}
