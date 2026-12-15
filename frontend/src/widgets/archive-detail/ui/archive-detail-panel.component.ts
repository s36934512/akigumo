import { Component, computed, inject, input, output } from "@angular/core";
import { MessageService } from "@openng/optimus-ui/api";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { ProgressSpinnerModule } from "@openng/optimus-ui/progressspinner";
import { injectQuery } from "@tanstack/angular-query";
import type { z } from "zod";

import { ArchiveQuery } from "#app/entities/archive";
import { AddArchiveConceptDialogComponent } from "#app/features/add-archive-concept";
import { AddArchiveConceptPairDialogComponent } from "#app/features/add-archive-concept-pair";
import { DeleteArchiveDialogComponent } from "#app/features/delete-archive";
import { injectRestoreArchiveMutation } from "#app/features/restore-archive";
import type {
    DeleteApiV1ArchiveBody,
    PostApiV1ArchiveTrashQuery200,
} from "#app/shared/api/generated-zod/model";


import { ArchiveInfoComponent } from "./archive-info.component";

type ArchiveDeletionItem = Extract<
    z.infer<typeof PostApiV1ArchiveTrashQuery200>,
    { type: "trash" }
>["deletionList"][number];

type OpenedDeletion = {
    archiveId: string;
    deletion: ArchiveDeletionItem;
};

@Component({
    selector: "widget-archive-detail-panel",
    standalone: true,
    imports: [ArchiveInfoComponent, ButtonModule, ProgressSpinnerModule],
    providers: [DialogService, MessageService],
    templateUrl: "./archive-detail-panel.component.html",
    styleUrl: "./archive-detail-panel.component.scss",
})
export class ArchiveDetailPanelComponent {
    private readonly dialogService = inject(DialogService);
    private readonly archiveQuery = inject(ArchiveQuery);
    protected readonly restoreArchiveMutation = injectRestoreArchiveMutation();

    readonly archiveId = input.required<string>();

    readonly deletion = input<ArchiveDeletionItem | null>(null);
    readonly parent = input<DeleteApiV1ArchiveBody["parent"]>();
    readonly deletionId = input<string | null>(null);

    readonly closed = output<void>();
    readonly restored = output<void>();

    protected readonly detailQuery = injectQuery(() =>
        this.archiveQuery.detail(this.archiveId()),
    );

    protected readonly archiveDetail = computed(
        () => this.detailQuery.data() ?? null,
    );

    protected onClose(): void {
        this.closed.emit();
    }

    protected onAddConcept(): void {
        this.dialogService.open(AddArchiveConceptDialogComponent, {
            header: "新增 Concept",
            width: "40rem",
            modal: true,
            inputValues: {
                archiveId: this.archiveId(),
            },
        });
    }

    protected onAddConceptPair(): void {
        this.dialogService.open(AddArchiveConceptPairDialogComponent, {
            header: "新增 Concept Pair",
            width: "40rem",
            modal: true,
            inputValues: {
                archiveId: this.archiveId(),
            },
        });
    }

    protected onDelete(): void {
        this.dialogService.open(DeleteArchiveDialogComponent, {
            header: "刪除 Archive",
            width: "32rem",
            modal: true,
            inputValues: {
                parent: this.parent(),
                archiveIdList: [this.archiveId()],
            },
        });
    }

    protected onRestore(): void {
        const deletionId = this.deletionId();

        if (!deletionId) {
            return;
        }

        this.restoreArchiveMutation.mutate([{ deletionId }], {
            onSuccess: () => this.restored.emit(),
        });
    }
}
