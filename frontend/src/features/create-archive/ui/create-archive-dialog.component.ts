import { Component, computed, inject, output, signal } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { InputTextModule } from "@openng/optimus-ui/inputtext";
import { injectInfiniteQuery } from "@tanstack/angular-query";

import {
    ArchiveCollectionQuery,
    type ArchiveScope,
    mergeArchiveList,
} from "#app/entities/archive";
import type { PostApiV1ArchiveCreateBody } from "#app/shared/api/model";

import { CreateArchiveMutation } from "../api/create-archive.mutation";

@Component({
    selector: "feature-create-archive",
    standalone: true,
    imports: [FormsModule, ButtonModule, InputTextModule],
    providers: [CreateArchiveMutation],
    templateUrl: "./create-archive-dialog.component.html",
})
export class CreateArchiveComponent {
    private readonly dialogRef = inject(DynamicDialogRef);
    private readonly archiveCollectionQuery = inject(ArchiveCollectionQuery);

    readonly archiveName = signal("");
    readonly archiveType =
        signal<PostApiV1ArchiveCreateBody["type"]>("COLLECTION");
    readonly saved = output<void>();

    readonly parentList = signal<
        NonNullable<PostApiV1ArchiveCreateBody["parentList"]>
    >([]);
    readonly scope = signal<ArchiveScope>({ type: "ROOT" });
    readonly scopeStack = signal<ArchiveScope[]>([]);

    readonly collectionQuery = injectInfiniteQuery(() =>
        this.archiveCollectionQuery.infiniteCollection({
            scope: this.scope(),
            archiveType: ["WORK", "SERIES", "COLLECTION"],
            pageSize: 100,
            sort: [{ field: "position", direction: "asc" }],
        }),
    );

    readonly archiveList = computed(() =>
        mergeArchiveList(this.collectionQuery.data()?.pages),
    );

    readonly createArchiveMutation = inject(CreateArchiveMutation);

    readonly isPending = computed(() =>
        this.createArchiveMutation.create.isPending(),
    );

    readonly canSubmit = computed(
        () => this.archiveName().trim().length > 0 && !this.isPending(),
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

    protected isParentSelected(archiveId: string): boolean {
        return this.parentList().some(
            (parent) =>
                parent.type === "ARCHIVE" && parent.archiveId === archiveId,
        );
    }

    protected toggleParent(archiveId: string, parentType: string): void {
        this.parentList.update((parentList) => {
            const isSelected = parentList.some(
                (parent) =>
                    parent.type === "ARCHIVE" && parent.archiveId === archiveId,
            );

            if (isSelected) {
                return parentList.filter(
                    (parent) =>
                        parent.type !== "ARCHIVE" ||
                        parent.archiveId !== archiveId,
                );
            }

            if (!this.canSelectParent(parentType)) {
                return parentList;
            }

            return [...parentList, { type: "ARCHIVE", archiveId }];
        });
    }

    submit(): void {
        if (!this.canSubmit()) {
            return;
        }

        this.createArchiveMutation.create.mutate(
            {
                name: this.archiveName().trim(),
                type: this.archiveType(),
                parentList: this.parentList(),
            },
            {
                onSuccess: () => {
                    this.dialogRef.close();
                    this.saved.emit();
                },
            },
        );
    }

    protected onCancel(): void {
        this.dialogRef.close();
    }

    protected canSelectParent(parentType: string): boolean {
        const childType = this.archiveType();

        switch (parentType) {
            case "COLLECTION":
                return true;

            case "SERIES":
                return childType === "WORK";

            case "WORK":
                return false;

            default:
                return false;
        }
    }

    protected setArchiveType(
        archiveType: PostApiV1ArchiveCreateBody["type"],
    ): void {
        if (this.archiveType() === archiveType) {
            return;
        }

        this.archiveType.set(archiveType);
        this.parentList.set([]);
    }
}
