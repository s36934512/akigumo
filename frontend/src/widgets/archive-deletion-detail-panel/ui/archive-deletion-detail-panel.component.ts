import { Component, input, output } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { ProgressSpinnerModule } from "@openng/optimus-ui/progressspinner";

import { injectRestoreArchiveMutation } from "#app/features/restore-archive";

@Component({
    selector: "widget-archive-deletion-detail-panel",
    standalone: true,
    imports: [ButtonModule, ProgressSpinnerModule],
    templateUrl: "./archive-deletion-detail-panel.component.html",
    styleUrl: "./archive-deletion-detail-panel.component.scss",
})
export class ArchiveDeletionDetailPanelComponent {
    protected readonly restoreArchiveMutation = injectRestoreArchiveMutation();

    readonly deletionId = input.required<string>();

    readonly closed = output<void>();
    readonly restored = output<void>();

    protected onClose(): void {
        this.closed.emit();
    }

    protected onRestore(): void {
        this.restoreArchiveMutation.mutate(
            [{ deletionId: this.deletionId() }],
            {
                onSuccess: () => this.restored.emit(),
            },
        );
    }
}
