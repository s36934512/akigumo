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

import type { Concept } from "#app/entities/concept/model/concept.schema";
import type { PostApiV1OntologyEditorBody } from "#app/shared/api/model";

import { EditConceptApi } from "../api/edit-concept.api";
import { EditConceptMutation } from "../api/edit-concept.mutation";

@Component({
    selector: "feature-edit-concept",
    standalone: true,
    imports: [FormsModule, ButtonModule, InputTextModule],
    providers: [EditConceptApi, EditConceptMutation],
    templateUrl: "./edit-concept-dialog.component.html",
})
export class EditConceptComponent {
    private readonly dialogRef = inject(DynamicDialogRef);
    readonly editConceptMutation = inject(EditConceptMutation);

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

    readonly saved = output<void>();

    readonly metadataValid = computed(() => {
        const value = this.conceptMetadata().trim();

        if (!value) {
            return true;
        }

        try {
            JSON.parse(value);
            return true;
        } catch {
            return false;
        }
    });

    readonly isPending = computed(() =>
        this.editConceptMutation.edit.isPending(),
    );

    readonly canSubmit = computed(() => {
        return (
            this.conceptName().trim().length > 0 &&
            this.metadataValid() &&
            !this.isPending()
        );
    });

    submit(): void {
        const name = this.conceptName().trim();
        const description = this.conceptDescription().trim();
        const metadataText = this.conceptMetadata().trim();

        if (!this.canSubmit()) {
            return;
        }

        const input: PostApiV1OntologyEditorBody = {
            id: this.concept().id,
            name,
            description,
            ...(metadataText ? { metadata: JSON.parse(metadataText) } : {}),
        };

        this.editConceptMutation.edit.mutate(input, {
            onSuccess: () => {
                this.dialogRef.close();
                this.saved.emit();
            },
        });
    }

    protected onCancel(): void {
        this.dialogRef.close();
    }
}
