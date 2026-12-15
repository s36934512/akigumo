import { JsonPipe } from "@angular/common";
import {
    Component,
    computed,
    effect,
    inject,
    input,
    output,
} from "@angular/core";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { injectQuery } from "@tanstack/angular-query";

import {
    type Concept,
    ConceptQuery,
    ConceptSchema,
    type RelationshipEntityReference,
} from "#app/entities/concept";
import { DeleteConceptDialogComponent } from "#app/features/delete-concept";
import { EditConceptDialogComponent } from "#app/features/edit-concept";
import { ViewConceptArchiveComponent } from "#app/features/view-concept-archive";
import { ConceptExplorerComponent } from "#app/widgets/concept-explorer";

import { toRelationshipElements } from "../../model/relationship.adapter";

@Component({
    selector: "page-concept-detail",
    imports: [JsonPipe, ViewConceptArchiveComponent, ConceptExplorerComponent],
    templateUrl: "./concept-detail.component.html",
    host: { class: "flex h-full min-h-0 flex-col overflow-hidden" },
})
export class ConceptDetailComponent {
    private readonly dialogService = inject(DialogService);
    private readonly conceptQuery = inject(ConceptQuery);

    readonly conceptId = input.required<string>();
    readonly listedConcept = input<Concept>();
    readonly nodeSelect = output<RelationshipEntityReference>();
    readonly closed = output<void>();

    protected readonly relationshipGraphQuery = injectQuery(() =>
        this.conceptQuery.relationship(this.conceptId()),
    );
    private readonly detail = computed(() => {
        const id = this.conceptId();
        return this.relationshipGraphQuery
            .data()
            ?.conceptList.find((item) => item.id === id);
    });
    protected readonly selectedConcept = computed(() => {
        const result = ConceptSchema.safeParse(this.detail());
        const concept = result.success ? result.data : this.listedConcept();
        return concept && !concept.deletedAt ? concept : null;
    });
    protected readonly relationshipGraphElements = computed(() => {
        const response = this.relationshipGraphQuery.data();
        return response
            ? toRelationshipElements(response)
            : { nodes: [], edges: [] };
    });

    constructor() {
        effect(() => {
            if (this.detail()?.["deletedAt"]) this.closed.emit();
        });
    }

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
