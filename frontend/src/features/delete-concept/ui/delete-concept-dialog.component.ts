import { Component, computed, inject, input } from "@angular/core";
import { MessageService } from "@openng/optimus-ui/api";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";

import type { DeleteApiV1OntologyBody } from "#app/shared/api/model";

import { injectDeleteConceptMutation } from "../mutation/delete-concept.mutation";

@Component({
    selector: "feature-delete-concept-dialog",
    imports: [ButtonModule],
    templateUrl: "./delete-concept-dialog.component.html",
})
export class DeleteConceptDialogComponent {
    private readonly dialogRef = inject(DynamicDialogRef);
    private readonly messageService = inject(MessageService);

    readonly conceptIdList = input.required<string[]>();

    protected readonly deleteConceptMutation = injectDeleteConceptMutation();

    readonly isPending = this.deleteConceptMutation.isPending;

    readonly canSubmit = computed(
        () => this.conceptIdList().length > 0 && !this.isPending(),
    );

    protected onCancel(): void {
        this.dialogRef.close();
    }

    protected onConfirm(): void {
        if (!this.canSubmit()) {
            return;
        }

        const input: DeleteApiV1OntologyBody = {
            conceptIdList: this.conceptIdList(),
        };

        this.deleteConceptMutation.mutate(input, {
            onSuccess: ({ workflowId }) => {
                this.messageService.add({
                    severity: "info",
                    summary: "刪除請求已受理",
                    detail: `已送出 ${input.conceptIdList.length} 筆資料的刪除操作。`,
                });

                this.dialogRef.close({ submitted: true, workflowId });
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
