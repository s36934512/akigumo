import { Component, inject, signal } from "@angular/core";
import { Router } from "@angular/router";
import { DrawerModule } from "@openng/optimus-ui/drawer";

import { ArchiveCollectionComponent } from "#app/widgets/archive-collection";
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail-panel";

type DetailPanelMode = "inline" | "overlay";

@Component({
    selector: "page-explorer",
    standalone: true,
    imports: [
        ArchiveCollectionComponent,
        ArchiveDetailPanelComponent,
        DrawerModule,
    ],
    templateUrl: "./explorer.component.html",
    styleUrl: "./explorer.component.scss",
})
export class ExplorerPageComponent {
    private readonly router = inject(Router);

    readonly openedArchiveId = signal<string | null>(null);
    readonly detailPanelMode = signal<DetailPanelMode>("inline");

    protected onArchiveOpen(archiveId: string): void {
        this.openedArchiveId.set(archiveId);
    }

    protected onArchiveClose(): void {
        this.openedArchiveId.set(null);
    }

    protected onArchiveDoubleClick(archiveId: string): void {
        void this.router.navigate(["/archive", archiveId]);
    }

    protected setDetailPanelMode(mode: DetailPanelMode): void {
        this.detailPanelMode.set(mode);
    }
}
