import { Component, computed, inject, input, signal } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { injectInfiniteQuery, injectQuery } from "@tanstack/angular-query";

import { ArchiveCollectionQuery, type ArchiveScope, mergeArchiveList } from "#app/entities/archive";
import type { PostApiV1ArchiveAttachCandidatesBodyTarget } from "#app/shared/api/model";
import { injectAttachArchiveMutation } from "../mutation/attach-archive.mutation";
import { AttachCandidatesQuery } from "../query/attach-candidates.query";

@Component({
    selector: "feature-attach-archive-dialog",
    templateUrl: "./attach-archive-dialog.component.html",
    imports: [ButtonModule],
})
export class AttachArchiveDialogComponent {
    private readonly dialogRef = inject(DynamicDialogRef);
    private readonly collection = inject(ArchiveCollectionQuery);
    private readonly candidates = inject(AttachCandidatesQuery);
    protected readonly mutation = injectAttachArchiveMutation();

    readonly target = input.required<PostApiV1ArchiveAttachCandidatesBodyTarget>();
    protected readonly choosingParents = computed(() => "childArchiveIdList" in this.target());
    protected readonly pathList = signal<{ id: string; name: string }[]>([]);
    protected readonly selectedMap = signal(new Map<string, string>());
    protected readonly isPending = this.mutation.isPending;
    protected readonly collectionQuery = injectInfiniteQuery(() => {
        const current = this.pathList().at(-1);
        const scope: ArchiveScope = current
            ? { type: "PARENT", parentId: current.id }
            : { type: "ROOT" };
        return this.collection.infiniteCollection({
            scope,
            archiveType: ["WORK", "SERIES", "COLLECTION"],
            pageSize: 100,
            sort: [{ field: "position", direction: "asc" }],
        });
    });
    private readonly itemList = computed(() => {
        const itemList = mergeArchiveList(this.collectionQuery.data()?.pages).map(
            ({ archive }) => ({
                id: archive.id,
                name: archive.name,
                browsable: archive.type !== "WORK",
            }),
        );
        if (this.choosingParents())
            itemList.unshift({ id: "ROOT", name: "根目錄", browsable: false });
        return itemList;
    });
    protected readonly preview = injectQuery(() =>
        this.candidates.candidates({
            target: this.target(),
            candidateIdList: [
                ...new Set([
                    ...this.itemList().map((item) => item.id),
                    ...this.selectedMap().keys(),
                ]),
            ]
                .filter((id) => id !== "ROOT")
                .sort(),
        }),
    );
    protected readonly fixedCount = computed(() => {
        const target = this.target();
        return "parent" in target ? 1 : target.childArchiveIdList.length;
    });
    private readonly existingMap = computed(
        () =>
            new Map(
                this.preview.data()?.candidateList.map((item) => [item.id, item.existingCount]),
            ),
    );
    protected readonly optionList = computed(() =>
        this.itemList()
            .map((item) => ({
                ...item,
                existing: this.existingMap().get(item.id),
            }))
            .filter((item) => item.browsable || item.existing !== undefined),
    );
    protected readonly unavailableSelection = computed(() =>
        [...this.selectedMap().keys()].some(
            (id) => (this.existingMap().get(id) ?? this.fixedCount()) >= this.fixedCount(),
        ),
    );
    protected readonly newCount = computed(() => {
        let count = 0;
        for (const id of this.selectedMap().keys()) {
            const existing = this.existingMap().get(id);
            if (existing === undefined || existing >= this.fixedCount()) return 0;
            count += this.fixedCount() - existing;
        }
        return count;
    });
    protected readonly canSubmit = computed(
        () =>
            this.newCount() > 0 &&
            !this.isPending() &&
            !this.preview.isFetching() &&
            !this.preview.isError(),
    );

    protected browse(item?: { id: string; name: string }): void {
        this.pathList.update((path) => (item ? [...path, item] : path.slice(0, -1)));
    }

    protected toggle(id: string, name: string): void {
        this.selectedMap.update((selected) => {
            const next = new Map(selected);
            if (next.has(id)) next.delete(id);
            else next.set(id, name);
            return next;
        });
    }

    protected submit(): void {
        if (!this.canSubmit()) return;
        const target = this.target();
        const idList = [...this.selectedMap().keys()];
        const payload =
            "parent" in target
                ? { parentList: [target.parent], childArchiveIdList: idList }
                : {
                      childArchiveIdList: target.childArchiveIdList,
                      parentList: idList.map((archiveId) =>
                          archiveId === "ROOT"
                              ? { type: "ROOT" as const }
                              : { type: "ARCHIVE" as const, archiveId },
                      ),
                  };
        this.mutation.mutate(payload, {
            onSuccess: () => this.close(),
            onError: () => void this.preview.refetch(),
        });
    }

    protected close(): void {
        this.dialogRef.close();
    }
}
