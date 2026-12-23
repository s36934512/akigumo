import {
    Component,
    computed,
    inject,
    input,
    output,
    signal,
} from "@angular/core";
import { injectInfiniteQuery } from "@tanstack/angular-query";

import { injectInteraction } from "#app/shared/model/interaction";
import { ArchiveTrashQuery } from "#app/entities/archive";
import { SelectionStore } from "#app/shared/model/selection-store";
import { GridColumnControlComponent } from "#app/shared/ui/grid-column-control";

import { ArchiveDeletionCardComponent } from "../archive-deletion-card/archive-deletion-card.component";

type ArchiveOpenEvent = {
    deletionId: string;
    archiveId: string;
};

@Component({
    selector: "widget-archive-trash",
    imports: [ArchiveDeletionCardComponent, GridColumnControlComponent],
    templateUrl: "./archive-trash.component.html",
    styleUrl: "./archive-trash.component.scss",
})
export class ArchiveTrashComponent {
    private readonly selectionStore = inject(SelectionStore);

    protected readonly archiveTrashQuery = inject(ArchiveTrashQuery);

    readonly selectionMode = input(false);

    readonly archiveOpen = output<ArchiveOpenEvent>();
    readonly archiveDoubleClick = output<string>();
    readonly deletionOpen = output<string>();

    readonly selectedIdSet = this.selectionStore.selectedIdSet;

    protected readonly columnCount = signal(6);

    protected readonly expandedDeletionId = signal<string | null>(null);

    protected readonly infiniteTrashQuery = injectInfiniteQuery(() =>
        this.archiveTrashQuery.infiniteTrash({
            type: "TRASH",
            pageSize: 30,
        }),
    );

    protected readonly deletionList = computed(
        () =>
            this.infiniteTrashQuery
                .data()
                ?.pages.flatMap((page) =>
                    page.type === "TRASH" ? page.deletionList : [],
                ) ?? [],
    );

    constructor() {
        injectInteraction({
            kind: "selection",
            handlers: { CANCEL_CURRENT_ACTION: () => this.selectionStore.clearSelection() },
        }, this.selectionStore.hasSelection);
    }

    protected loadNextPage(): void {
        if (
            this.infiniteTrashQuery.hasNextPage() &&
            !this.infiniteTrashQuery.isFetchingNextPage()
        ) {
            void this.infiniteTrashQuery.fetchNextPage();
        }
    }

    protected onDeletionClick(deletionId: string): void {
        if (this.selectionMode()) {
            this.selectionStore.toggleSelect(deletionId);
        }

        this.deletionOpen.emit(deletionId);
    }

    protected onDeletionDoubleClick(deletionId: string): void {
        if (this.selectionMode()) {
            return;
        }

        this.expandedDeletionId.update((currentId) =>
            currentId === deletionId ? null : deletionId,
        );
    }

    protected onArchiveClick(deletionId: string, archiveId: string): void {
        if (this.selectionMode()) {
            return;
        }

        this.archiveOpen.emit({
            deletionId,
            archiveId,
        });
    }

    protected onArchiveDoubleClick(archiveId: string): void {
        if (this.selectionMode()) {
            return;
        }

        this.archiveDoubleClick.emit(archiveId);
    }
}
