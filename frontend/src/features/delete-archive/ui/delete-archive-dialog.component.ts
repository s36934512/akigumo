import { Component, computed, inject, input } from "@angular/core";
import { MessageService } from "@openng/optimus-ui/api";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";

import type { DeleteApiV1ArchiveBody } from "#app/shared/api/model";

import { injectDeleteArchiveMutation } from "../mutation/delete-archive.mutation";

@Component({
    selector: "feature-delete-archive-dialog",
    imports: [ButtonModule],
    templateUrl: "./delete-archive-dialog.component.html",
})
export class DeleteArchiveDialogComponent {
    private readonly dialogRef = inject(DynamicDialogRef);
    private readonly messageService = inject(MessageService);

    readonly parent = input.required<DeleteApiV1ArchiveBody["parent"]>();
    readonly archiveIdList = input.required<string[]>();

    protected readonly deleteArchiveMutation = injectDeleteArchiveMutation();

    readonly isPending = this.deleteArchiveMutation.isPending;

    readonly canSubmit = computed(
        () => this.archiveIdList().length > 0 && !this.isPending(),
    );

    protected onCancel(): void {
        this.dialogRef.close();
    }

    protected onConfirm(): void {
        if (!this.canSubmit()) {
            return;
        }

        const input: DeleteApiV1ArchiveBody = {
            parent: this.parent(),
            archiveIdList: this.archiveIdList(),
        };

        this.deleteArchiveMutation.mutate(input, {
            onSuccess: () => {
                this.messageService.add({
                    severity: "success",
                    summary: "刪除成功",
                    detail: `已送出 ${input.archiveIdList.length} 筆資料的刪除操作。`,
                });

                this.dialogRef.close({ deleted: true });
            },
            onError: () => {
                this.messageService.add({
                    severity: "error",
                    summary: "刪除失敗",
                    detail: "無法刪除資料，請稍後再試。",
                });
            },
        });
    }
}
