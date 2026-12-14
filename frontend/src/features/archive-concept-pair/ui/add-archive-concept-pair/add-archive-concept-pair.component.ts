import {
    Component,
    computed,
    inject,
    input,
    output,
    signal,
} from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { injectQuery } from "@tanstack/angular-query";

import { ArchiveQuery } from "#app/entities/archive";
import type { PostApiV1ArchiveConceptPairBodyItem } from "#app/shared/api/model";

import { ArchiveConceptPairApi, ArchiveConceptPairMutation } from "../../api";
import {
    SelectStatementConceptComponent,
    type StatementSelection,
} from "../select-statement-concept/select-statement-concept.component";
import {
    SelectValueConceptComponent,
    type ValueSelection,
} from "../select-value-concept/select-value-concept.component";

type PairItem = PostApiV1ArchiveConceptPairBodyItem["pairList"][number];

interface PairDraft {
    statement: PairItem["statement"];
    statementLabel: string;
    value: PairItem["value"];
    valueLabelList: string[];
}

@Component({
    selector: "feature-add-archive-concept-pair",
    standalone: true,
    imports: [
        ButtonModule,
        SelectStatementConceptComponent,
        SelectValueConceptComponent,
    ],
    providers: [ArchiveConceptPairApi, ArchiveConceptPairMutation],
    templateUrl: "./add-archive-concept-pair.component.html",
    styleUrl: "./add-archive-concept-pair.component.scss",
})
export class AddArchiveConceptPairComponent {
    private readonly dialogRef = inject(DynamicDialogRef);
    private readonly archiveQuery = inject(ArchiveQuery);

    readonly archiveId = input.required<string>();
    readonly submitted = output<string>();

    readonly archiveConceptPairMutation = inject(ArchiveConceptPairMutation);

    readonly statementSelection = signal<StatementSelection | null>(null);
    readonly valueSelectionList = signal<ValueSelection[]>([]);

    /**
     * 子元件透過 resetKey 感知父元件要求的重設。
     */
    readonly resetKey = signal(0);

    readonly pairList = signal<PairDraft[]>([]);

    readonly archiveDetailQuery = injectQuery(() =>
        this.archiveQuery.detail(this.archiveId()),
    );

    readonly currentArchive = computed(
        () => this.archiveDetailQuery.data()?.archive ?? null,
    );

    readonly isPending = computed(() =>
        this.archiveConceptPairMutation.add.isPending(),
    );

    readonly canAddPair = computed(
        () =>
            !this.isPending() &&
            !!this.currentArchive() &&
            !this.archiveDetailQuery.isPending() &&
            !this.archiveDetailQuery.isError() &&
            !!this.statementSelection() &&
            this.valueSelectionList().length > 0,
    );

    readonly canSubmit = computed(
        () =>
            !this.isPending() &&
            !!this.currentArchive() &&
            !this.archiveDetailQuery.isPending() &&
            !this.archiveDetailQuery.isError() &&
            this.pairList().length > 0,
    );

    onStatementSelectionChange(selection: StatementSelection | null): void {
        this.statementSelection.set(selection);
    }

    onValueSelectionChange(valueSelectionList: ValueSelection[]): void {
        this.valueSelectionList.set(valueSelectionList);
    }

    addPair(): void {
        if (!this.canAddPair()) {
            return;
        }

        const statement = this.statementSelection();
        const valueSelectionList = this.valueSelectionList();

        if (!statement || valueSelectionList.length === 0) {
            return;
        }

        this.pairList.update((current) => [
            ...current,
            {
                statement: statement.payload,
                statementLabel: statement.label,
                value: valueSelectionList.map((item) => item.payload),
                valueLabelList: valueSelectionList.map((item) => item.label),
            },
        ]);

        this.resetCurrentPair();
    }

    removePair(index: number): void {
        this.pairList.update((current) =>
            current.filter((_, itemIndex) => itemIndex !== index),
        );
    }

    submit(): void {
        const archive = this.currentArchive();
        const pairList = this.pairList();

        if (!this.canSubmit() || !archive || pairList.length === 0) {
            return;
        }

        const input: PostApiV1ArchiveConceptPairBodyItem[] = [
            {
                targetId: archive.id,
                pairList: pairList.map(({ statement, value }) => ({
                    statement,
                    value,
                })),
            },
        ];

        this.archiveConceptPairMutation.add.mutate(input, {
            onSuccess: ({ workflowId }) => {
                this.pairList.set([]);
                this.resetCurrentPair();
                this.submitted.emit(workflowId);
            },
        });
    }

    protected onCancel(): void {
        this.dialogRef.close();
    }

    private resetCurrentPair(): void {
        this.statementSelection.set(null);
        this.valueSelectionList.set([]);
        this.resetKey.update((current) => current + 1);
    }
}
