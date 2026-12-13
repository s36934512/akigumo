import { Component, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { DrawerModule } from "@openng/optimus-ui/drawer";

import { SelectionStore } from "#app/shared/model/selection-store";
import { ArchiveDeletionDetailPanelComponent } from "#app/widgets/archive-deletion-detail-panel";
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail-panel";
import { ArchiveTrashComponent } from "#app/widgets/archive-trash";

type DetailPanelMode = "inline" | "overlay";

type OpenedArchive = {
    deletionId: string;
    archiveId: string;
};

type OpenedDeletion = {
    deletionId: string;
};

@Component({
    selector: "page-archive-trash",
    standalone: true,
    imports: [
        ArchiveTrashComponent,
        ArchiveDetailPanelComponent,
        ArchiveDeletionDetailPanelComponent,
        DrawerModule,
    ],
    templateUrl: "./archive-trash-page.component.html",
    styleUrl: "./archive-trash-page.component.scss",
    providers: [SelectionStore],
})
export class ArchiveTrashPageComponent {
    private readonly router = inject(Router);

    readonly openedArchive = signal<OpenedArchive | null>(null);
    readonly openedDeletion = signal<OpenedDeletion | null>(null);

    readonly detailPanelMode = signal<DetailPanelMode>("inline");

    protected onArchiveOpen(openedArchive: OpenedArchive): void {
        this.openedDeletion.set(null);
        this.openedArchive.set(openedArchive);
    }

    protected onDeletionOpen(deletionId: string): void {
        this.openedArchive.set(null);
        this.openedDeletion.set({ deletionId });
    }

    protected onArchiveClose(): void {
        this.openedArchive.set(null);
    }

    protected onDeletionClose(): void {
        this.openedDeletion.set(null);
    }

    protected onArchiveDoubleClick(archiveId: string): void {
        void this.router.navigate(["/archive", archiveId]);
    }

    protected setDetailPanelMode(mode: DetailPanelMode): void {
        this.detailPanelMode.set(mode);
    }
}
