import { injectInteractionDialogService } from "#app/shared/ui/interaction-dialog";
import {
    Component,
    computed,
    input,
    linkedSignal,
    output,
} from "@angular/core";
import type {
    ConceptDisplayItem,
    ConceptRelationshipResponse,
} from "#app/entities/concept";
import {
    type ConceptStatement,
    getConceptStatementList,
} from "../model/concept-statement";
import { ConceptStatementDialogComponent } from "./concept-statement-dialog/concept-statement-dialog.component";

@Component({
    selector: "feature-edit-concept-statement",
    templateUrl: "./edit-concept-statement.component.html",
    host: { class: "mb-6 block text-sm" },
})
export class EditConceptStatementComponent {
    private readonly dialogService = injectInteractionDialogService();
    readonly concept = input.required<ConceptDisplayItem>();
    readonly relationship = input.required<ConceptRelationshipResponse>();
    readonly opened = output<string>();

    protected readonly statementList = computed(() =>
        getConceptStatementList(this.relationship(), this.concept().id),
    );
    protected readonly selectionMap = linkedSignal({
        source: this.statementList,
        computation: () => new Map<string, Set<string>>(),
    });

    protected toggleValue(statementId: string, valueId: string) {
        const nextMap = new Map(this.selectionMap());
        const selectedSet = new Set(nextMap.get(statementId));
        if (selectedSet.has(valueId)) selectedSet.delete(valueId);
        else selectedSet.add(valueId);
        nextMap.set(statementId, selectedSet);
        this.selectionMap.set(nextMap);
    }

    protected removeSelected(statement: ConceptStatement) {
        const selectedSet = this.selectionMap().get(statement.id);
        const valueList = statement.valueList.filter((value) =>
            selectedSet?.has(value.id),
        );
        if (valueList.length)
            this.openDialog({
                statement: { ...statement, valueList },
                remove: true,
            });
    }

    protected openValue(
        statement: ConceptStatement,
        value: ConceptDisplayItem,
        remove = false,
    ) {
        this.openDialog({
            statement: { ...statement, valueList: [value] },
            remove,
        });
    }

    protected openDialog({
        statement,
        remove = false,
        appendTo,
    }: {
        statement?: ConceptStatement;
        remove?: boolean;
        appendTo?: ConceptStatement;
    } = {}) {
        this.dialogService.open(ConceptStatementDialogComponent, {
            header: remove
                ? "移除關聯"
                : statement
                  ? "編輯關聯"
                  : appendTo
                    ? "新增 VALUE"
                    : "建立關聯",
            width: "38rem",
            modal: true,
            inputValues: {
                concept: this.concept(),
                statement,
                remove,
                appendTo,
            },
        });
    }
}
