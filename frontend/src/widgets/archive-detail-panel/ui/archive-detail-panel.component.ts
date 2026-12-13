import { Component, computed, inject, input, output } from "@angular/core";
import { MessageService } from "@openng/optimus-ui/api";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { ProgressSpinnerModule } from "@openng/optimus-ui/progressspinner";
import { injectQuery } from "@tanstack/angular-query-experimental";
import type { z } from "zod";

import { ArchiveQuery } from "#app/entities/archive/model/archive.query";
import { AddArchiveConceptComponent } from "#app/features/archive-concept";
import { AddArchiveConceptPairComponent } from "#app/features/archive-concept-pair";
import { ArchiveDeleteDialogComponent } from "#app/features/archive-delete";
import { ArchiveInfoComponent } from "#app/features/archive-info";
import {
    ArchiveRestoreMutation,
    archiveRestoreProviders,
} from "#app/features/archive-restore";
import type {
    DeleteApiV1ArchiveBody,
    PostApiV1ArchiveTrashQuery200,
} from "#app/shared/api/generated-zod/model";

type ArchiveDetailMode = "normal" | "trash";
type ArchiveDeletionItem = Extract<
    z.infer<typeof PostApiV1ArchiveTrashQuery200>,
    { type: "trash" }
>["deletionList"][number];

@Component({
    selector: "widget-archive-detail-panel",
    standalone: true,
    imports: [ArchiveInfoComponent, ButtonModule, ProgressSpinnerModule],
    providers: [DialogService, MessageService, archiveRestoreProviders],
    templateUrl: "./archive-detail-panel.component.html",
    styleUrl: "./archive-detail-panel.component.scss",
})
export class ArchiveDetailPanelComponent {
    private readonly dialogService = inject(DialogService);
    private readonly archiveQuery = inject(ArchiveQuery);
    private readonly archiveRestoreMutation = inject(ArchiveRestoreMutation);

    readonly archiveId = input.required<string>();
    readonly mode = input<ArchiveDetailMode>("normal");
    readonly deletion = input<ArchiveDeletionItem | null>(null);
    readonly parent = input.required<DeleteApiV1ArchiveBody["parent"]>();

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
        this.dialogService.open(AddArchiveConceptComponent, {
            header: "新增 Concept",
            width: "40rem",
            modal: true,
            inputValues: {
                archiveId: this.archiveId(),
            },
        });
    }

    protected onAddConceptPair(): void {
        this.dialogService.open(AddArchiveConceptPairComponent, {
            header: "新增 Concept Pair",
            width: "40rem",
            modal: true,
            inputValues: {
                archiveId: this.archiveId(),
            },
        });
    }

    protected onDelete(): void {
        this.dialogService.open(ArchiveDeleteDialogComponent, {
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
        const deletion = this.deletion();

        if (!deletion) {
            return;
        }

        this.archiveRestoreMutation.restore.mutate(
            [
                {
                    deletionId: "placehold",
                },
            ],
            {
                onSuccess: () => this.restored.emit(),
            },
        );
    }
}
