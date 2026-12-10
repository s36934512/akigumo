import {
    CdkDrag,
    CdkDragPlaceholder,
    CdkDropList,
    moveItemInArray,
} from "@angular/cdk/drag-drop";
import {
    Component,
    computed,
    inject,
    input,
    output,
    signal,
} from "@angular/core";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import {
    injectInfiniteQuery,
    injectQuery,
} from "@tanstack/angular-query-experimental";

import {
    ArchiveCardComponent,
    ArchiveListItemComponent,
    ArchiveQuery,
} from "#app/entities/archive";
import type { ArchiveType } from "#app/entities/archive/model/archive.schema";
import { ArchiveAttachApi } from "#app/features/archive-attach";
import { ArchiveAttachDialogComponent } from "#app/features/archive-attach/ui/archive-attach-dialog.component";
import {
    ArchiveReorderMutation,
    archiveReorderProviders,
} from "#app/features/archive-reorder";
import { CreateArchiveComponent } from "#app/features/create-archive";
import { createArchiveProviders } from "#app/features/create-archive/create-archive.provider";
import { uploadProviders } from "#app/features/upload-file";
import { UploadDropDirective } from "#app/features/upload-file/ui/upload-drop.directive";
import type { PostApiV1ArchiveQueryBodyScope } from "#app/shared/api/model";
import { OverlayCoordinatorService } from "#app/shared/ui/overlay-panel";

import type {
    ArchiveLoadMode,
    ArchiveSortDirection,
    ArchiveSortField,
    ArchiveViewMode,
} from "../model/archive-collection-toolbar";
import { ArchiveCollectionToolbarComponent } from "./archive-collection-toolbar/archive-collection-toolbar.component";

interface ArchiveSort {
    field: ArchiveSortField;
    direction: ArchiveSortDirection;
}

const DEFAULT_COLUMN_COUNT = 6;

@Component({
    selector: "widget-archive-collection",
    standalone: true,
    imports: [
        ArchiveCardComponent,
        ArchiveListItemComponent,
        UploadDropDirective,
        ArchiveCollectionToolbarComponent,
        CdkDrag,
        CdkDragPlaceholder,
        CdkDropList,
    ],
    templateUrl: "./archive-collection.component.html",
    styleUrl: "./archive-collection.component.scss",
    providers: [
        uploadProviders,
        archiveReorderProviders,
        OverlayCoordinatorService,
        DialogService,
        createArchiveProviders,
        ArchiveAttachApi,
    ],
})
export class ArchiveCollectionComponent {
    private readonly archiveQuery = inject(ArchiveQuery);
    private readonly archiveReorderMutation = inject(ArchiveReorderMutation);
    private readonly dialogService = inject(DialogService);

    readonly scope = input.required<PostApiV1ArchiveQueryBodyScope>();

    readonly selectionMode = input(false);
    readonly selectedIdSet = input<ReadonlySet<string>>(new Set());

    readonly archiveClick = output<string>();
    readonly archiveDoubleClick = output<string>();
    readonly archiveMiddleClick = output<string>();

    protected readonly viewMode = signal<ArchiveViewMode>("grid");
    protected readonly columnCount = signal(DEFAULT_COLUMN_COUNT);
    protected readonly archiveType = signal<ArchiveType[]>([]);
    protected readonly searchQuery = signal("");
    protected readonly loadMode = signal<ArchiveLoadMode>("pagination");
    protected readonly sort = signal<ArchiveSort[]>([
        { field: "position", direction: "asc" },
    ]);
    protected readonly isReordering = signal(false);
    protected readonly originalOrder = signal<string[]>([]);
    protected readonly reorderedIds = signal<string[]>([]);
    protected readonly page = signal(1);
    protected readonly pageSize = signal(30);
    protected readonly isDraggingFiles = signal(false);
    protected readonly isDraggingArchive = signal(false);

    readonly archiveList = computed(() => {
        if (this.loadMode() === "infinite") {
            return (
                this.infiniteCollectionQuery
                    .data()
                    ?.pages.flatMap((page) => page.archiveList) ?? []
            );
        }

        return this.collectionQuery.data()?.archiveList ?? [];
    });

    protected readonly displayedArchives = computed(() => {
        if (!this.isReordering()) {
            return this.archiveList();
        }

        const items = this.archiveList();
        const itemMap = new Map(items.map((item) => [item.archive.id, item]));

        return this.reorderedIds()
            .map((id) => itemMap.get(id))
            .filter((item) => item !== undefined);
    });

    readonly isEmpty = computed(() => this.archiveList().length === 0);

    readonly totalPage = computed(
        () => this.collectionQuery.data()?.pagination.totalPage ?? 1,
    );

    protected readonly reorderArchiveList = computed(() => {
        const archiveList =
            this.infiniteCollectionQuery
                .data()
                ?.pages.flatMap((page) => page.archiveList) ?? [];

        const archiveMap = new Map(
            archiveList.map((item) => [item.archive.id, item]),
        );

        return this.reorderedIds()
            .map((id) => archiveMap.get(id))
            .filter((item) => item !== undefined);
    });

    protected readonly hasOrderChanged = computed(() => {
        const original = this.originalOrder();
        const reordered = this.reorderedIds();

        return (
            original.length !== reordered.length ||
            original.some((id, index) => id !== reordered[index])
        );
    });

    readonly hasNextPage = computed(() => {
        if (this.loadMode() === "infinite") {
            return this.infiniteCollectionQuery.hasNextPage();
        }

        return this.collectionQuery.data()?.pagination.hasNextPage ?? false;
    });

    readonly isLoading = computed(() => {
        if (this.loadMode() === "infinite") {
            return this.infiniteCollectionQuery.isFetching();
        }

        return this.collectionQuery.isFetching();
    });

    readonly isInitialLoading = computed(() => {
        if (this.loadMode() === "infinite") {
            return this.infiniteCollectionQuery.isPending();
        }

        return this.collectionQuery.isPending();
    });

    readonly isInitialError = computed(
        () => this.isError() && this.archiveList().length === 0,
    );

    readonly isError = computed(() => {
        if (this.loadMode() === "infinite") {
            return this.infiniteCollectionQuery.isError();
        }

        return this.collectionQuery.isError();
    });

    protected readonly canEnterReorderMode = computed(
        () =>
            !this.selectionMode() &&
            this.searchQuery().trim() === "" &&
            this.archiveType().length === 0 &&
            this.sortField() === "position" &&
            this.sortDirection() === "asc",
    );

    readonly error = computed(() => {
        if (this.loadMode() === "infinite") {
            return this.infiniteCollectionQuery.error();
        }

        return this.collectionQuery.error();
    });

    protected readonly sortField = computed(
        () => this.sort()[0]?.field ?? "position",
    );

    protected readonly sortDirection = computed(
        () => this.sort()[0]?.direction ?? "asc",
    );

    private readonly orderListQuery = injectQuery(() => ({
        ...this.archiveQuery.orderList({
            parent: { type: "ROOT" },
        }),
        enabled: false,
    }));

    protected readonly collectionQuery = injectQuery(() =>
        this.archiveQuery.collection({
            scope: this.scope(),
            archiveType: this.archiveType(),
            page: this.page(),
            pageSize: this.pageSize(),
            sort: this.sort(),
            search: this.searchQuery(),
            include: {
                currentFile: true,
            },
        }),
    );

    protected readonly infiniteCollectionQuery = injectInfiniteQuery(() =>
        this.archiveQuery.infiniteCollection({
            scope: this.scope(),
            archiveType: this.archiveType(),
            pageSize: this.pageSize(),
            sort: this.sort(),
            search: this.searchQuery(),
            include: {
                currentFile: true,
            },
        }),
    );

    protected onArchiveClick(archiveId: string): void {
        this.archiveClick.emit(archiveId);
    }

    protected onArchiveDoubleClick(archiveId: string): void {
        if (this.selectionMode()) {
            return;
        }

        this.archiveDoubleClick.emit(archiveId);
    }

    protected onArchiveMiddleClick(archiveId: string): void {
        if (this.selectionMode()) {
            return;
        }

        this.archiveMiddleClick.emit(archiveId);
    }

    protected onReorderDrop(previousIndex: number, currentIndex: number): void {
        if (previousIndex === currentIndex) {
            return;
        }

        this.reorderedIds.update((ids) => {
            const reordered = [...ids];

            moveItemInArray(reordered, previousIndex, currentIndex);

            return reordered;
        });
    }

    protected onArchiveDragStarted(): void {
        console.log("Drag started");
        this.isDraggingArchive.set(true);
    }

    protected onArchiveDragEnded(): void {
        this.isDraggingArchive.set(false);
    }

    protected isSelected(archiveId: string): boolean {
        return this.selectedIdSet().has(archiveId);
    }

    readonly isFetchingNextPage = computed(
        () =>
            this.loadMode() === "infinite" &&
            this.infiniteCollectionQuery.isFetchingNextPage(),
    );

    readonly isFetchNextPageError = computed(
        () =>
            this.loadMode() === "infinite" &&
            this.infiniteCollectionQuery.isFetchNextPageError(),
    );

    protected setViewMode(mode: ArchiveViewMode): void {
        this.viewMode.set(mode);
    }

    protected setSortField(field: ArchiveSortField): void {
        this.sort.update((sortList) => [
            {
                field,
                direction: sortList[0]?.direction ?? "asc",
            },
        ]);
        this.page.set(1);
    }

    protected setLoadMode(mode: ArchiveLoadMode): void {
        if (this.loadMode() === mode) {
            return;
        }

        this.loadMode.set(mode);
        this.page.set(1);
    }

    protected setSearchQuery(value: string): void {
        this.searchQuery.set(value);
        this.page.set(1);
    }

    protected setArchiveType(archiveType: ArchiveType[]): void {
        this.archiveType.set(archiveType);
        this.page.set(1);
    }

    protected setSortDirection(direction: ArchiveSortDirection): void {
        this.sort.update((sortList) => {
            const primarySort = sortList[0];

            if (!primarySort) {
                return sortList;
            }

            return [{ ...primarySort, direction }, ...sortList.slice(1)];
        });

        this.page.set(1);
    }

    protected readonly canDecreaseColumnCount = computed(
        () => this.columnCount() > 1,
    );

    protected readonly canIncreaseColumnCount = computed(
        () => this.columnCount() < 12,
    );

    protected decreaseColumnCount(): void {
        this.columnCount.update((count) => Math.max(1, count - 1));
    }

    protected increaseColumnCount(): void {
        this.columnCount.update((count) => Math.min(12, count + 1));
    }

    protected loadNextPage(): void {
        if (this.loadMode() === "infinite") {
            if (
                this.infiniteCollectionQuery.hasNextPage() &&
                !this.infiniteCollectionQuery.isFetchingNextPage()
            ) {
                void this.infiniteCollectionQuery.fetchNextPage();
            }

            return;
        }

        if (this.hasNextPage() && !this.collectionQuery.isFetching()) {
            this.page.update((page) => page + 1);
        }
    }

    protected loadRetry(): void {
        if (this.loadMode() === "infinite") {
            void this.infiniteCollectionQuery.refetch();
        } else {
            void this.collectionQuery.refetch();
        }
    }

    protected retryNextPage(): void {
        if (
            this.infiniteCollectionQuery.hasNextPage() &&
            !this.infiniteCollectionQuery.isFetchingNextPage()
        ) {
            void this.infiniteCollectionQuery.fetchNextPage();
        }
    }

    protected previousPage(): void {
        this.page.update((page) => Math.max(1, page - 1));
    }

    protected async enterReorderMode(): Promise<void> {
        try {
            const orderResult = await this.orderListQuery.refetch();

            if (!orderResult.data) {
                return;
            }

            await this.fetchAllArchives();

            const orderedIds = orderResult.data.orderedChildIdList;

            this.originalOrder.set([...orderedIds]);
            this.reorderedIds.set([...orderedIds]);

            this.isReordering.set(true);
        } catch (error) {
            console.error("Failed to enter reorder mode", error);
        }
    }

    protected cancelReorder(): void {
        this.originalOrder.set([]);
        this.reorderedIds.set([]);
        this.isReordering.set(false);
    }

    protected saveOrder(): void {
        const orderedArchiveIdList = this.reorderedIds();

        if (!this.hasOrderChanged() || orderedArchiveIdList.length === 0) {
            return;
        }

        const scope = this.scope();

        const parent =
            scope.type === "ROOT"
                ? { type: "ROOT" as const }
                : {
                      type: "ARCHIVE" as const,
                      archiveId: scope.parentId,
                  };

        this.archiveReorderMutation.reorder.mutate({
            parent,
            orderedArchiveIdList,
        });
    }

    private async fetchAllArchives(): Promise<void> {
        while (this.infiniteCollectionQuery.hasNextPage()) {
            const result = await this.infiniteCollectionQuery.fetchNextPage();

            if (result.isError) {
                throw result.error;
            }
        }
    }

    protected onCreateArchive(): void {
        this.dialogService.open(CreateArchiveComponent, {
            header: "新增 Archive",
            width: "40rem",
            modal: true,
        });
    }

    protected onAttachArchive(): void {
        this.dialogService.open(ArchiveAttachDialogComponent, {
            header: "加入既有 Archive",
            width: "40rem",
            modal: true,
            data: {
                scope: this.scope(),
            },
        });
    }
}
