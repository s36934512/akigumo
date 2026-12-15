import {
    Component,
    computed,
    inject,
    input,
    linkedSignal,
    output,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { InputTextModule } from "@openng/optimus-ui/inputtext";

import { type Concept, parseConceptMetadata } from "#app/entities/concept";
import type { PostApiV1OntologyEditorBody } from "#app/shared/api/model";

import { injectEditConceptMutation } from "../mutation/edit-concept.mutation";

@Component({
    selector: "feature-edit-concept-dialog",
    imports: [FormsModule, ButtonModule, InputTextModule],
    templateUrl: "./edit-concept-dialog.component.html",
})
export class EditConceptDialogComponent {
    private readonly dialogRef = inject(DynamicDialogRef);
    protected readonly editConceptMutation = injectEditConceptMutation();

    readonly concept = input.required<Concept>();

    readonly conceptName = linkedSignal(() => this.concept().name);

    readonly conceptDescription = linkedSignal(
        () => this.concept().description ?? "",
    );

    readonly conceptMetadata = linkedSignal(() =>
        this.concept().metadata === undefined
            ? ""
            : JSON.stringify(this.concept().metadata, null, 2),
    );

    readonly submitted = output<string>();

    readonly metadata = computed(() =>
        parseConceptMetadata(this.conceptMetadata()),
    );
    readonly isPending = this.editConceptMutation.isPending;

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

        const input: PostApiV1OntologyEditorBody = {
            id: this.concept().id,
            name,
            description,
            metadata: this.metadata().value,
        };

        this.editConceptMutation.mutate(input, {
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
