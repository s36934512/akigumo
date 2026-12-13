import { Component, inject, input, output } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { ProgressSpinnerModule } from "@openng/optimus-ui/progressspinner";

import {
    ArchiveRestoreMutation,
    archiveRestoreProviders,
} from "#app/features/archive-restore";

@Component({
    selector: "widget-archive-deletion-detail-panel",
    standalone: true,
    imports: [ButtonModule, ProgressSpinnerModule],
    providers: [archiveRestoreProviders],
    templateUrl: "./archive-deletion-detail-panel.component.html",
    styleUrl: "./archive-deletion-detail-panel.component.scss",
})
export class ArchiveDeletionDetailPanelComponent {
    private readonly archiveRestoreMutation = inject(ArchiveRestoreMutation);

    readonly deletionId = input.required<string>();

    readonly closed = output<void>();
    readonly restored = output<void>();

    protected onClose(): void {
        this.closed.emit();
    }

    protected onRestore(): void {
        this.archiveRestoreMutation.restore.mutate(
            [{ deletionId: this.deletionId() }],
            {
                onSuccess: () => this.restored.emit(),
            },
        );
    }
}
