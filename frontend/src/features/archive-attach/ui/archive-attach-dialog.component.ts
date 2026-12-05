import { Component, computed, inject, signal } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import {
    DynamicDialogConfig,
    DynamicDialogRef,
} from "@openng/optimus-ui/dynamicdialog";
import { injectQuery } from "@tanstack/angular-query-experimental";

import { ArchiveQuery } from "#app/entities/archive";
import type { PostApiV1ArchiveQueryBodyScope } from "#app/shared/api/model";

import { ArchiveAttachMutation } from "../api/archive-attach.mutation";

@Component({
    selector: "feature-archive-attach-dialog",
    standalone: true,
    templateUrl: "./archive-attach-dialog.component.html",
    imports: [ButtonModule],
    providers: [ArchiveAttachMutation],
})
export class ArchiveAttachDialogComponent {
    private readonly dialogRef = inject(DynamicDialogRef);
    private readonly dialogConfig = inject(DynamicDialogConfig);
    private readonly archiveQuery = inject(ArchiveQuery);
    private readonly archiveAttachMutation = inject(ArchiveAttachMutation);

    readonly parentScope = signal<PostApiV1ArchiveQueryBodyScope>(
        this.dialogConfig.data.scope,
    );

    readonly scope = signal<PostApiV1ArchiveQueryBodyScope>({
        type: "ROOT",
    });

    readonly scopeStack = signal<PostApiV1ArchiveQueryBodyScope[]>([]);
    readonly selectedArchiveIdSet = signal<Set<string>>(new Set());

    readonly collectionQuery = injectQuery(() =>
        this.archiveQuery.collection({
            scope: this.scope(),
            archiveType: ["WORK", "SERIES", "COLLECTION"],
            page: 1,
            pageSize: 100,
            sort: [{ field: "position", direction: "asc" }],
        }),
    );

    readonly isPending = computed(() =>
        this.archiveAttachMutation.attach.isPending(),
    );

    readonly canSubmit = computed(
        () => this.selectedArchiveIdSet().size > 0 && !this.isPending(),
    );

    readonly archiveList = computed(
        () => this.collectionQuery.data()?.archiveList ?? [],
    );

    protected openArchive(archiveId: string): void {
        this.scopeStack.update((stack) => [...stack, this.scope()]);
        this.scope.set({ type: "PARENT", parentId: archiveId });
    }

    protected goBack(): void {
        const previousScope = this.scopeStack().at(-1);

        if (!previousScope) {
            return;
        }

        this.scope.set(previousScope);
        this.scopeStack.update((stack) => stack.slice(0, -1));
    }

    protected isSelected(archiveId: string): boolean {
        return this.selectedArchiveIdSet().has(archiveId);
    }

    protected toggleSelection(archiveId: string): void {
        this.selectedArchiveIdSet.update((selectedIdSet) => {
            const next = new Set(selectedIdSet);

            if (next.has(archiveId)) {
                next.delete(archiveId);
            } else {
                next.add(archiveId);
            }

            return next;
        });
    }

    protected submit(): void {
        if (!this.canSubmit()) {
            return;
        }

        const scope = this.parentScope();

        const parent =
            scope.type === "ROOT"
                ? { type: "ROOT" as const }
                : {
                      type: "ARCHIVE" as const,
                      archiveId: scope.parentId,
                  };

        this.archiveAttachMutation.attach.mutate(
            {
                parent,
                childArchiveIdList: [...this.selectedArchiveIdSet()],
            },
            {
                onSuccess: () => this.dialogRef.close(),
            },
        );
    }

    protected onCancel(): void {
        this.dialogRef.close();
    }
}
