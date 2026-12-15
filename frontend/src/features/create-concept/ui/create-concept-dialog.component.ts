import { Component, computed, inject, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { InputTextModule } from "@openng/optimus-ui/inputtext";
import { parseConceptMetadata } from "#app/entities/concept";

import type { PostApiV1OntologyRegistryBodyItem } from "#app/shared/api/model";

import { injectCreateConceptMutation } from "../mutation/create-concept.mutation";

@Component({
    selector: "feature-create-concept-dialog",
    imports: [FormsModule, ButtonModule, InputTextModule],
    templateUrl: "./create-concept-dialog.component.html",
})
export class CreateConceptDialogComponent {
    private readonly dialogRef = inject(DynamicDialogRef);

    readonly conceptName = signal("");

    readonly conceptDescription = signal("");

    readonly conceptMetadata = signal("");
    readonly submitted = output<string>();

    protected readonly createConceptMutation = injectCreateConceptMutation();

    readonly metadata = computed(() =>
        parseConceptMetadata(this.conceptMetadata()),
    );
    readonly isPending = this.createConceptMutation.isPending;

    readonly canSubmit = computed(() => {
        return (
            this.conceptName().trim().length > 0 &&
            this.metadata().valid &&
            !this.isPending()
        );
    });

    submit(): void {
        const name = this.conceptName().trim();
        const description = this.conceptDescription().trim();

        if (!this.canSubmit()) {
            return;
        }

        const input: PostApiV1OntologyRegistryBodyItem[] = [
            {
                name,
                metadata: this.metadata().value,
                ...(description ? { description } : {}),
            },
        ];

        this.createConceptMutation.mutate(input, {
            onSuccess: ({ workflowId }) => {
                this.submitted.emit(workflowId);
                this.dialogRef.close({ workflowId });
            },
        });
    }

    protected onCancel(): void {
        this.dialogRef.close();
    }
}
