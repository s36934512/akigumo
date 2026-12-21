import {
    Component,
    input,
    type OnChanges,
    output,
    type SimpleChanges,
    signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ButtonModule } from "@openng/optimus-ui/button";
import { InputTextModule } from "@openng/optimus-ui/inputtext";
import {
    type ConceptDisplayItem,
    ConceptSelectorComponent,
} from "#app/entities/concept";
import type { PostApiV1ArchiveConceptPairBodyItemPairListItemStatement } from "#app/shared/api/model";

type AddMode = "existing" | "create";

export interface StatementSelection {
    payload: PostApiV1ArchiveConceptPairBodyItemPairListItemStatement;
    label: string;
}

@Component({
    selector: "feature-select-statement-concept",
    imports: [
        FormsModule,
        ButtonModule,
        InputTextModule,
        ConceptSelectorComponent,
    ],
    templateUrl: "./select-statement-concept.component.html",
    host: { class: "block min-w-0" },
})
export class SelectStatementConceptComponent implements OnChanges {
    readonly disabled = input(false);
    readonly resetKey = input(0);

    readonly selectionChange = output<StatementSelection | null>();

    readonly mode = signal<AddMode>("existing");
    readonly selectedConcept = signal<ConceptDisplayItem | null>(null);
    readonly newStatementName = signal("");

    ngOnChanges(changes: SimpleChanges): void {
        if (changes["resetKey"] && !changes["resetKey"].firstChange) {
            this.reset();
        }
    }

    setMode(mode: AddMode): void {
        if (this.disabled()) {
            return;
        }

        if (mode === this.mode()) return;
        this.mode.set(mode);
        this.selectedConcept.set(null);
        this.newStatementName.set("");
        this.emitSelection(null);
    }

    selectConcept(concept: ConceptDisplayItem | null): void {
        if (this.disabled()) return;
        this.selectedConcept.set(concept);
        this.emitSelection(
            concept
                ? { payload: { id: concept.id }, label: concept.name }
                : null,
        );
    }

    setNewStatementName(name: string): void {
        if (this.disabled()) {
            return;
        }

        this.newStatementName.set(name);

        const normalizedName = name.trim();

        this.emitSelection(
            normalizedName
                ? {
                      payload: { name: normalizedName },
                      label: normalizedName,
                  }
                : null,
        );
    }

    private reset(): void {
        this.mode.set("existing");
        this.selectedConcept.set(null);
        this.newStatementName.set("");
        this.emitSelection(null);
    }

    private emitSelection(selection: StatementSelection | null): void {
        this.selectionChange.emit(selection);
    }
}
