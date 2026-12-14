import {
    CdkDrag,
    CdkDragPlaceholder,
    CdkDropList,
    moveItemInArray,
} from "@angular/cdk/drag-drop";
import {
    afterNextRender,
    Component,
    computed,
    type ElementRef,
    effect,
    Injector,
    inject,
    input,
    output,
    signal,
    viewChild,
} from "@angular/core";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { injectInfiniteQuery, injectQuery } from "@tanstack/angular-query";

import {
    ArchiveCardComponent,
    ArchiveListItemComponent,
    ArchiveCollectionQuery,
    type ArchiveScope,
    type ArchiveType,
    mergeArchiveList,
} from "#app/entities/archive";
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
    private readonly archiveCollectionQuery = inject(ArchiveCollectionQuery);
    private readonly archiveReorderMutation = inject(ArchiveReorderMutation);
    private readonly dialogService = inject(DialogService);

    readonly scope = input.required<ArchiveScope>();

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
    protected readonly reorderedIdList = signal<string[]>([]);
    protected readonly page = signal(1);
    protected readonly pageSize = signal(30);
    protected readonly isDraggingFiles = signal(false);
    protected readonly isDraggingArchive = signal(false);

    private readonly injector = inject(Injector);
    private readonly viewport = viewChild<ElementRef<HTMLElement>>("viewport");
    private readonly isPreparingOrder = signal(false);

    private readonly filter = computed(() => ({
        scope: this.scope(),
        archiveType: [...this.archiveType()].sort(),
        pageSize: this.pageSize(),
        sort: this.sort(),
        search: this.searchQuery().trim(),
        include: { currentFile: true },
    }));

    protected readonly collectionQuery = injectInfiniteQuery(() =>
        this.archiveCollectionQuery.infiniteCollection(
            this.filter(),
            this.loadMode() === "pagination" ? 1 : 5,
        ),
    );

    private readonly reorderQuery = injectInfiniteQuery(() => ({
        ...this.archiveCollectionQuery.infiniteCollection(this.filter()),
        enabled: false,
    }));

    readonly archiveList = computed(() =>
        mergeArchiveList(this.collectionQuery.data()?.pages),
    );
    readonly isEmpty = computed(() => this.archiveList().length === 0);
    readonly totalPage = computed(() => {
        const pagination = this.collectionQuery.data()?.pages[0]?.pagination;
        return pagination
            ? Math.ceil(pagination.total / pagination.pageSize)
            : 0;
    });

    protected readonly reorderArchiveList = computed(() => {
        const archiveList = mergeArchiveList(this.reorderQuery.data()?.pages);
        const archiveMap = new Map(
            archiveList.map((item) => [item.archive.id, item]),
        );
        return this.reorderedIdList()
            .map((id) => archiveMap.get(id))
            .filter((item) => item !== undefined);
    });

    protected readonly hasOrderChanged = computed(() => {
        const original = this.originalOrder();
        const reordered = this.reorderedIdList();

        return (
            original.length !== reordered.length ||
            original.some((id, index) => id !== reordered[index])
        );
    });

    readonly hasNextPage = computed(() => this.collectionQuery.hasNextPage());
    readonly hasPreviousPage = computed(() =>
        this.collectionQuery.hasPreviousPage(),
    );
    readonly isLoading = computed(
        () => this.collectionQuery.isFetching() || this.isPreparingOrder(),
    );
    readonly isInitialLoading = computed(() =>
        this.collectionQuery.isPending(),
    );
    readonly isInitialError = computed(
        () => this.collectionQuery.isError() && this.isEmpty(),
    );

    protected readonly canEnterReorderMode = computed(
        () =>
            !this.selectionMode() &&
            this.searchQuery().trim() === "" &&
            this.archiveType().length === 0 &&
            this.sortField() === "position" &&
            this.sortDirection() === "asc",
    );

    protected readonly sortField = computed(
        () => this.sort()[0]?.field ?? "position",
    );

    protected readonly sortDirection = computed(
        () => this.sort()[0]?.direction ?? "asc",
    );

    private readonly orderListQuery = injectQuery(() => {
        const scope = this.scope();
        return {
            ...this.archiveCollectionQuery.orderList({
                parent:
                    scope.type === "ROOT"
                        ? scope
                        : { type: "ARCHIVE", archiveId: scope.parentId },
            }),
            enabled: false,
        };
    });

    constructor() {
        effect(() => {
            this.filter();
            this.loadMode();
            this.cancelReorder();
            const viewport = this.viewport()?.nativeElement;
            if (viewport) viewport.scrollTop = 0;
        });
        effect(() => {
            if (
                !this.collectionQuery.data()?.pages[0]?.pagination
                    .hasPreviousPage
            ) {
                this.page.set(1);
            }
        });
    }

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

        this.reorderedIdList.update((ids) => {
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
            this.collectionQuery.isFetchingNextPage(),
    );

    readonly isFetchNextPageError = computed(
        () =>
            this.loadMode() === "infinite" &&
            this.collectionQuery.isFetchNextPageError(),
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
    }

    protected setLoadMode(mode: ArchiveLoadMode): void {
        if (this.loadMode() === mode) {
            return;
        }

        this.loadMode.set(mode);
    }

    protected setSearchQuery(value: string): void {
        this.searchQuery.set(value);
    }

    protected setArchiveType(archiveType: ArchiveType[]): void {
        this.archiveType.set(archiveType);
    }

    protected setSortDirection(direction: ArchiveSortDirection): void {
        this.sort.update((sortList) => {
            const primarySort = sortList[0];

            if (!primarySort) {
                return sortList;
            }

            return [{ ...primarySort, direction }, ...sortList.slice(1)];
        });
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

    protected onCollectionScroll(viewport: HTMLElement): void {
        if (
            this.loadMode() !== "infinite" ||
            this.collectionQuery.isError() ||
            this.isReordering()
        )
            return;
        if (viewport.scrollTop <= 80 && this.hasPreviousPage()) {
            void this.previousPage();
        } else if (
            viewport.scrollHeight -
                viewport.scrollTop -
                viewport.clientHeight <=
            80
        ) {
            void this.loadNextPage();
        }
    }

    protected loadNextPage(): Promise<void> {
        return this.loadCollectionPage(false);
    }

    protected previousPage(): Promise<void> {
        return this.loadCollectionPage(true);
    }

    private async loadCollectionPage(previous: boolean): Promise<void> {
        if (
            this.isLoading() ||
            (previous ? !this.hasPreviousPage() : !this.hasNextPage())
        )
            return;
        const filter = this.filter();
        const mode = this.loadMode();
        const viewport = this.viewport()?.nativeElement;
        if (!viewport) return;
        const top = viewport.getBoundingClientRect().top;
        const anchor = Array.from(
            viewport.querySelectorAll(".archive-collection__drag-item"),
        ).find((item) => item.getBoundingClientRect().bottom > top);
        const offset = anchor?.getBoundingClientRect().top;
        const currentPage = this.page();
        const result = previous
            ? await this.collectionQuery.fetchPreviousPage({
                  cancelRefetch: false,
              })
            : await this.collectionQuery.fetchNextPage({
                  cancelRefetch: false,
              });

        if (
            result.isError ||
            !result.data ||
            filter !== this.filter() ||
            mode !== this.loadMode()
        )
            return;
        if (mode === "pagination") {
            this.page.set(Math.max(1, currentPage + (previous ? -1 : 1)));
            viewport.scrollTop = 0;
        } else if (anchor && offset !== undefined) {
            afterNextRender(
                () => {
                    if (
                        anchor.isConnected &&
                        filter === this.filter() &&
                        mode === this.loadMode()
                    ) {
                        viewport.scrollTop +=
                            anchor.getBoundingClientRect().top - offset;
                    }
                },
                { injector: this.injector },
            );
        }
    }

    protected loadRetry(): void {
        void this.collectionQuery.refetch();
    }

    protected async enterReorderMode(): Promise<void> {
        if (!this.canEnterReorderMode() || this.isLoading()) return;
        const filter = this.filter();
        this.isPreparingOrder.set(true);
        try {
            const orderResult = await this.orderListQuery.refetch();
            if (!orderResult.isSuccess || filter !== this.filter()) return;
            const orderedIdList = orderResult.data.orderedChildIdList;
            let result = await this.reorderQuery.refetch();
            while (
                result.isSuccess &&
                result.data.pages.at(-1)?.pagination.nextCursor &&
                filter === this.filter()
            ) {
                result = await this.reorderQuery.fetchNextPage({
                    cancelRefetch: false,
                });
            }
            if (!result.isSuccess || filter !== this.filter()) return;
            const archiveList = mergeArchiveList(result.data.pages);
            if (
                archiveList.length !== orderedIdList.length ||
                archiveList.some(
                    (item, index) => item.archive.id !== orderedIdList[index],
                )
            )
                return;
            this.originalOrder.set([...orderedIdList]);
            this.reorderedIdList.set([...orderedIdList]);
            this.isReordering.set(true);
        } finally {
            this.isPreparingOrder.set(false);
        }
    }

    protected cancelReorder(): void {
        this.originalOrder.set([]);
        this.reorderedIdList.set([]);
        this.isReordering.set(false);
    }

    protected saveOrder(): void {
        const orderedArchiveIdList = this.reorderedIdList();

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

        this.archiveReorderMutation.reorder.mutate(
            {
                parent,
                orderedArchiveIdList,
            },
            { onSuccess: () => this.cancelReorder() },
        );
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
