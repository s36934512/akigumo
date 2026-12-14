import {
    Component,
    computed,
    inject,
    input,
    output,
    signal,
} from "@angular/core";
import { injectInfiniteQuery } from "@tanstack/angular-query";

import { ArchiveTrashQuery } from "#app/entities/archive";
import { SelectionStore } from "#app/shared/model/selection-store";
import { OverlayCoordinatorService } from "#app/shared/ui/overlay-panel";

import { ArchiveDeletionCardComponent } from "./archive-deletion-card.component";
import { ArchiveTrashToolbarComponent } from "./archive-trash-toolbar.component";

const DEFAULT_COLUMN_COUNT = 6;
const MIN_COLUMN_COUNT = 1;
const MAX_COLUMN_COUNT = 12;
const DEFAULT_PAGE_SIZE = 30;

type ArchiveOpenEvent = {
    deletionId: string;
    archiveId: string;
};

@Component({
    selector: "widget-archive-trash",
    standalone: true,
    imports: [ArchiveDeletionCardComponent, ArchiveTrashToolbarComponent],
    templateUrl: "./archive-trash.component.html",
    styleUrl: "./archive-trash.component.scss",
    providers: [OverlayCoordinatorService],
})
export class ArchiveTrashComponent {
    private readonly selectionStore = inject(SelectionStore);

    protected readonly archiveTrashQuery = inject(ArchiveTrashQuery);

    readonly selectionMode = input(false);

    readonly archiveOpen = output<ArchiveOpenEvent>();
    readonly archiveDoubleClick = output<string>();
    readonly deletionOpen = output<string>();

    readonly selectedIdSet = this.selectionStore.selectedIdSet;

    protected readonly columnCount = signal(DEFAULT_COLUMN_COUNT);
    protected readonly pageSize = signal(DEFAULT_PAGE_SIZE);

    protected readonly expandedDeletionId = signal<string | null>(null);

    protected readonly infiniteTrashQuery = injectInfiniteQuery(() =>
        this.archiveTrashQuery.infiniteTrash({
            type: "TRASH",
            pageSize: this.pageSize(),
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

    protected readonly isLoading = computed(() =>
        this.infiniteTrashQuery.isPending(),
    );

    readonly isEmpty = computed(
        () => !this.isLoading() && this.deletionList().length === 0,
    );

    protected readonly canDecreaseColumnCount = computed(
        () => this.columnCount() > MIN_COLUMN_COUNT,
    );

    protected readonly canIncreaseColumnCount = computed(
        () => this.columnCount() < MAX_COLUMN_COUNT,
    );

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

    protected onDeletionMiddleClick(deletionId: string): void {
        if (this.selectionMode()) {
            return;
        }

        // 目前不處理 Deletion 中鍵操作。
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

    protected isExpanded(deletionId: string): boolean {
        return this.expandedDeletionId() === deletionId;
    }

    protected isSelected(deletionId: string): boolean {
        return this.selectedIdSet().has(deletionId);
    }

    protected decreaseColumnCount(): void {
        this.columnCount.update((count) =>
            Math.max(MIN_COLUMN_COUNT, count - 1),
        );
    }

    protected increaseColumnCount(): void {
        this.columnCount.update((count) =>
            Math.min(MAX_COLUMN_COUNT, count + 1),
        );
    }
}
