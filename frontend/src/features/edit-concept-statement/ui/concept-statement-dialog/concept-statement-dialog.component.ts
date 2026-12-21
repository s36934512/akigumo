import {
    Component,
    computed,
    inject,
    input,
    linkedSignal,
    signal,
} from "@angular/core";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import {
    type ConceptDisplayItem,
    ConceptSelectorComponent,
} from "#app/entities/concept";
import type { ConceptStatement } from "../../model/concept-statement";
import { injectConceptStatementMutation } from "../../mutation/concept-statement.mutation";

@Component({
    selector: "feature-concept-statement-dialog",
    imports: [ConceptSelectorComponent],
    templateUrl: "./concept-statement-dialog.component.html",
})
export class ConceptStatementDialogComponent {
    private readonly dialogRef = inject(DynamicDialogRef);
    readonly concept = input.required<ConceptDisplayItem>();
    readonly statement = input<ConceptStatement>();
    readonly appendTo = input<ConceptStatement>();
    readonly remove = input(false);
    protected readonly change = injectConceptStatementMutation();

    protected readonly direction = linkedSignal<"SUBJECT" | "VALUE" | "KEY">(
        () => {
            const previous = this.statement();
            if (!previous || previous.subject.id === this.concept().id)
                return "SUBJECT";
            return previous.valueList.some(
                (item) => item.id === this.concept().id,
            )
                ? "VALUE"
                : "KEY";
        },
    );

    protected readonly key = linkedSignal(
        () => this.appendTo()?.key ?? this.statement()?.key ?? null,
    );
    protected readonly selectedSubject = linkedSignal(
        () => this.statement()?.subject ?? null,
    );
    protected readonly selectedValue = linkedSignal<ConceptDisplayItem | null>(
        () => this.statement()?.valueList[0] ?? null,
    );
    protected readonly selectedList = signal<ConceptDisplayItem[]>([]);
    protected readonly subject = computed(
        () =>
            this.appendTo()?.subject ??
            (this.direction() === "SUBJECT"
                ? this.concept()
                : this.selectedSubject()),
    );
    protected readonly valueList = computed(() => {
        if (this.remove()) return this.statement()?.valueList ?? [];
        if (this.direction() === "VALUE") return [this.concept()];
        if (!this.statement()) return this.selectedList();
        const value = this.selectedValue();
        return value ? [value] : [];
    });
    protected readonly valueLabel = computed(
        () =>
            this.valueList()
                .map((item) => item.name)
                .join("、") || "待選擇",
    );
    protected readonly hasSelfReference = computed(() =>
        this.valueList().some((item) => item.id === this.subject()?.id),
    );
    protected readonly draft = computed(() => {
        const subject = this.subject();
        const key = this.key();
        const valueList = this.valueList();
        if (!subject || !key || !valueList.length || this.hasSelfReference())
            return;
        return { subject, key, valueList };
    });

    protected switchDirection(direction: "SUBJECT" | "VALUE") {
        if (direction === this.direction()) return;
        if (this.statement()) {
            if (direction === "VALUE")
                this.selectedSubject.set(this.selectedValue());
            else this.selectedValue.set(this.selectedSubject());
        }
        this.direction.set(direction);
    }

    protected submit() {
        const previous = this.statement();
        const next = this.remove() ? undefined : this.draft();
        if (this.change.isPending() || (this.remove() ? !previous : !next))
            return;
        this.change.mutate(
            { previous, next },
            {
                onSuccess: (result) => this.dialogRef.close(result),
            },
        );
    }

    protected cancel() {
        this.dialogRef.close();
    }
}
