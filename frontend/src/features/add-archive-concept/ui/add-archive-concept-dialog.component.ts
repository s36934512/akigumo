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

import { injectAddArchiveConceptMutation } from "../mutation/add-archive-concept.mutation";
import {
    CreateArchiveConceptComponent,
    type NewConcept,
} from "./create-archive-concept/create-archive-concept.component";
import { SelectArchiveConceptComponent } from "./select-archive-concept/select-archive-concept.component";

type AddMode = "existing" | "create";

@Component({
    selector: "feature-add-archive-concept-dialog",
    imports: [
        ButtonModule,
        SelectArchiveConceptComponent,
        CreateArchiveConceptComponent,
    ],
    templateUrl: "./add-archive-concept-dialog.component.html",
    styleUrl: "./add-archive-concept-dialog.component.scss",
})
export class AddArchiveConceptDialogComponent {
    private readonly dialogRef = inject(DynamicDialogRef);
    private readonly archiveQuery = inject(ArchiveQuery);
    protected readonly addArchiveConceptMutation =
        injectAddArchiveConceptMutation();

    readonly archiveId = input.required<string>();
    readonly submitted = output<string>();

    readonly mode = signal<AddMode>("existing");
    readonly selectedConceptIdList = signal<string[]>([]);
    readonly newConceptDraft = signal<NewConcept | null>(null);

    readonly archiveDetailQuery = injectQuery(() =>
        this.archiveQuery.detail(this.archiveId()),
    );

    readonly currentArchive = computed(
        () => this.archiveDetailQuery.data()?.archive ?? null,
    );

    readonly existingConceptIdList = computed(
        () =>
            this.archiveDetailQuery
                .data()
                ?.conceptList.filter((item) => item.type === null)
                .map((item) => item.concept.id) ?? [],
    );

    readonly availableConceptIdList = computed(() => {
        const existingIdSet = new Set(this.existingConceptIdList());
        return this.selectedConceptIdList().filter(
            (id) => !existingIdSet.has(id),
        );
    });

    readonly isPending = this.addArchiveConceptMutation.isPending;

    readonly canSubmit = computed(() => {
        if (
            this.isPending() ||
            this.archiveDetailQuery.isPending() ||
            this.archiveDetailQuery.isError() ||
            !this.currentArchive()
        ) {
            return false;
        }

        return this.mode() === "existing"
            ? this.availableConceptIdList().length > 0
            : !!this.newConceptDraft();
    });

    setMode(mode: AddMode): void {
        if (this.isPending()) {
            return;
        }

        if (mode === this.mode()) return;
        this.mode.set(mode);
        this.selectedConceptIdList.set([]);
        this.newConceptDraft.set(null);
    }

    submit(): void {
        const archive = this.currentArchive();

        if (!archive || !this.canSubmit()) {
            return;
        }

        const isCreating = this.mode() === "create";
        const draft = this.newConceptDraft();

        this.addArchiveConceptMutation.mutate(
            [
                {
                    archiveId: archive.id,
                    conceptIdList: isCreating
                        ? []
                        : this.availableConceptIdList(),
                    newConceptList: isCreating && draft ? [draft] : [],
                },
            ],
            {
                onSuccess: ({ workflowId }) => {
                    this.submitted.emit(workflowId);
                    this.dialogRef.close({ workflowId });
                },
            },
        );
    }

    cancel(): void {
        this.dialogRef.close();
    }
}
