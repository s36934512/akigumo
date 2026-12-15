import {
    CdkDrag,
    CdkDragPlaceholder,
    CdkDropList,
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
    linkedSignal,
    output,
    signal,
    viewChild,
} from "@angular/core";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { injectInfiniteQuery } from "@tanstack/angular-query";

import {
    ArchiveCardComponent,
    ArchiveCollectionQuery,
    ArchiveListItemComponent,
    type ArchiveScope,
    type ArchiveType,
    mergeArchiveList,
} from "#app/entities/archive";
import { AttachArchiveDialogComponent } from "#app/features/attach-archive";
import { CreateArchiveDialogComponent } from "#app/features/create-archive";
import { ReorderArchiveComponent } from "#app/features/reorder-archive";
import { UploadDropDirective } from "#app/features/upload-file";
import { OverlayCoordinatorService } from "#app/shared/ui/overlay-panel";

import type {
    ArchiveLoadMode,
    ArchiveSortDirection,
    ArchiveSortField,
    ArchiveViewMode,
} from "../model/archive-collection-toolbar";
import { ArchiveCollectionToolbarComponent } from "./archive-collection-toolbar/archive-collection-toolbar.component";

@Component({
    selector: "widget-archive-collection",
    imports: [
        ReorderArchiveComponent,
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
    providers: [OverlayCoordinatorService, DialogService],
})
export class ArchiveCollectionComponent {
    private readonly archiveCollectionQuery = inject(ArchiveCollectionQuery);
    private readonly dialogService = inject(DialogService);

    readonly scope = input.required<ArchiveScope>();

    readonly selectionMode = input(false);
    readonly selectedIdSet = input<ReadonlySet<string>>(new Set());

    readonly archiveClick = output<string>();
    readonly archiveDoubleClick = output<string>();
    readonly archiveMiddleClick = output<string>();

    protected readonly viewMode = signal<ArchiveViewMode>("grid");
    protected readonly columnCount = signal(6);
    protected readonly archiveTypeList = signal<ArchiveType[]>([]);
    protected readonly searchQuery = signal("");
    protected readonly loadMode = signal<ArchiveLoadMode>("pagination");
    protected readonly sortField = signal<ArchiveSortField>("position");
    protected readonly sortDirection = signal<ArchiveSortDirection>("asc");
    protected readonly isDraggingFiles = signal(false);
    protected readonly isDraggingArchive = signal(false);

    private readonly injector = inject(Injector);
    private readonly viewport = viewChild<ElementRef<HTMLElement>>("viewport");
    private readonly reorder = viewChild(ReorderArchiveComponent);

    protected readonly filter = computed(() => ({
        scope: this.scope(),
        archiveType: [...this.archiveTypeList()].sort(),
        pageSize: 30,
        sort: [{ field: this.sortField(), direction: this.sortDirection() }],
        search: this.searchQuery().trim(),
        include: { currentFile: true },
    }));

    protected readonly collectionQuery = injectInfiniteQuery(() =>
        this.archiveCollectionQuery.infiniteCollection(
            this.filter(),
            this.loadMode() === "pagination" ? 1 : 5,
        ),
    );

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

    protected readonly page = linkedSignal({
        source: () =>
            this.collectionQuery.data()?.pages[0]?.pagination.hasPreviousPage,
        computation: (hasPrevious, previous): number =>
            hasPrevious ? (previous?.value ?? 1) : 1,
    });
    protected readonly isLoading = computed(
        () =>
            this.collectionQuery.isFetching() || !!this.reorder()?.preparing(),
    );

    constructor() {
        effect(() => {
            this.filter();
            this.loadMode();
            const viewport = this.viewport()?.nativeElement;
            if (viewport) viewport.scrollTop = 0;
        });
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

    protected onCollectionScroll(viewport: HTMLElement): void {
        if (
            this.loadMode() !== "infinite" ||
            this.collectionQuery.isError() ||
            this.reorder()?.active()
        )
            return;
        if (
            viewport.scrollTop <= 80 &&
            this.collectionQuery.hasPreviousPage()
        ) {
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
            (previous
                ? !this.collectionQuery.hasPreviousPage()
                : !this.collectionQuery.hasNextPage())
        )
            return;
        const filter = this.filter();
        const mode = this.loadMode();
        const viewport = this.viewport()?.nativeElement;
        if (!viewport) return;
        const top = viewport.getBoundingClientRect().top;
        const anchor =
            mode === "infinite"
                ? Array.from(
                      viewport.querySelectorAll(
                          ".archive-collection__drag-item",
                      ),
                  ).find((item) => item.getBoundingClientRect().bottom > top)
                : undefined;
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

    protected onCreateArchive(): void {
        this.dialogService.open(CreateArchiveDialogComponent, {
            header: "新增 Archive",
            width: "40rem",
            modal: true,
        });
    }

    protected onAttachArchive(): void {
        this.dialogService.open(AttachArchiveDialogComponent, {
            header: "加入既有 Archive",
            width: "40rem",
            modal: true,
            data: {
                scope: this.scope(),
            },
        });
    }
}
