import { Component, computed, effect, inject, input, output } from "@angular/core";
import { RouterLink } from "@angular/router";
import { MessageService } from "@openng/optimus-ui/api";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { ProgressSpinnerModule } from "@openng/optimus-ui/progressspinner";
import { injectQuery } from "@tanstack/angular-query";

import { injectInteractionDialogService } from "#app/shared/ui/interaction-dialog";
import { ArchiveQuery, getArchiveIconPath } from "#app/entities/archive";
import { DeleteArchiveDialogComponent } from "#app/features/delete-archive";
import type { DeleteApiV1ArchiveBody } from "#app/shared/api/model";

import { OverflowTextDirective } from "#app/shared/ui/overflow-text";
import { injectArchiveConceptDialogs } from "../../lib/archive-concept-dialogs";
import { ArchiveInfoComponent } from "../archive-info/archive-info.component";

@Component({
    selector: "widget-archive-detail-panel",
    imports: [
        OverflowTextDirective,
        ArchiveInfoComponent,
        ButtonModule,
        ProgressSpinnerModule,
        RouterLink,
    ],
    providers: [DialogService, MessageService],
    templateUrl: "./archive-detail-panel.component.html",
    styleUrl: "./archive-detail-panel.component.scss",
})
export class ArchiveDetailPanelComponent {
    private readonly dialogService = injectInteractionDialogService();
    private readonly archiveQuery = inject(ArchiveQuery);

    readonly archiveId = input.required<string>();
    readonly parent = input<DeleteApiV1ArchiveBody["parent"]>();
    readonly allowDeleted = input(false);
    readonly closed = output<void>();

    protected readonly conceptDialogs = injectArchiveConceptDialogs(
        this.archiveId,
    );
    protected readonly detailQuery = injectQuery(() =>
        this.archiveQuery.detail(this.archiveId()),
    );
    protected readonly parentsQuery = injectQuery(() =>
        this.archiveQuery.parents(this.archiveId()),
    );

    protected readonly archiveDetail = this.detailQuery.data;
    protected readonly getArchiveIconPath = getArchiveIconPath;

    // A delete request only submits a workflow. Wait for refreshed query data.
    private readonly shouldClose = computed(() => {
        if (this.allowDeleted()) return false;

        const archive = this.archiveDetail()?.archive;
        if (
            archive?.id === this.archiveId() &&
            this.detailQuery.isSuccess() &&
            !this.detailQuery.isFetching() &&
            (archive.deletedAt !== null || archive.status === "DELETED")
        ) {
            return true;
        }

        const parent = this.parent();
        const parentList = this.parentsQuery.data();
        if (
            !parent ||
            !parentList ||
            !this.parentsQuery.isSuccess() ||
            this.parentsQuery.isFetching()
        ) {
            return false;
        }

        return !parentList.some((item) =>
            parent.type === "ROOT"
                ? item.type === "ROOT"
                : item.type === "ARCHIVE" && item.archiveId === parent.archiveId,
        );
    });

    constructor() {
        effect(() => {
            if (this.shouldClose()) this.closed.emit();
        });
    }

    protected onDelete(parent: DeleteApiV1ArchiveBody["parent"]): void {
        this.dialogService.open(DeleteArchiveDialogComponent, {
            header: "刪除 Archive",
            width: "32rem",
            modal: true,
            inputValues: {
                parent,
                archiveIdList: [this.archiveId()],
            },
        });
    }
}
