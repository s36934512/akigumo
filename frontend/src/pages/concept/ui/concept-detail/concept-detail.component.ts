import { injectInteractionDialogService } from "#app/shared/ui/interaction-dialog";
import { JsonPipe } from "@angular/common";
import { Component, input, output } from "@angular/core";
import type {
    Concept,
    ConceptRelationshipResponse,
} from "#app/entities/concept";
import { DeleteConceptDialogComponent } from "#app/features/delete-concept";
import { EditConceptDialogComponent } from "#app/features/edit-concept";
import { EditConceptStatementComponent } from "#app/features/edit-concept-statement";
import { EditEquivalenceComponent } from "#app/features/edit-equivalence";
import { ViewConceptArchiveComponent } from "#app/features/view-concept-archive";

@Component({
    selector: "page-concept-detail",
    imports: [
        EditConceptStatementComponent,
        EditEquivalenceComponent,
        JsonPipe,
        ViewConceptArchiveComponent,
    ],
    templateUrl: "./concept-detail.component.html",
    host: { class: "flex min-h-64 flex-1 flex-col overflow-hidden" },
})
export class ConceptDetailComponent {
    private readonly dialogService = injectInteractionDialogService();
    readonly selectedConcept = input.required<Concept | null>();
    readonly relationship = input.required<
        ConceptRelationshipResponse | undefined
    >();
    readonly pending = input.required<boolean>();
    readonly opened = output<string>();
    readonly closed = output<void>();

    protected onEditConcept(): void {
        const concept = this.selectedConcept();
        if (!concept) return;
        this.dialogService.open(EditConceptDialogComponent, {
            header: "編輯 Concept",
            width: "40rem",
            modal: true,
            inputValues: {
                concept,
            },
        });
    }

    protected onDeleteConcept(): void {
        const concept = this.selectedConcept();
        if (!concept) return;
        this.dialogService.open(DeleteConceptDialogComponent, {
            header: "刪除 Concept",
            width: "40rem",
            modal: true,
            inputValues: {
                conceptIdList: [concept.id],
            },
        });
    }
}
