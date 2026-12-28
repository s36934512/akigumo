import { ArchiveImpressionDirective } from "#app/entities/activity";
import {
    CdkDrag,
    CdkDragPlaceholder,
    CdkDragPreview,
    CdkDropList,
} from "@angular/cdk/drag-drop";
import { Router } from "@angular/router";
import { CdkScrollable } from "@angular/cdk/scrolling";
import {
    afterNextRender,
    Component,
    computed,
    DestroyRef,
    ElementRef,
    effect,
    Injector,
    inject,
    input,
    linkedSignal,
    output,
    resource,
    signal,
    untracked,
    viewChild,
    viewChildren,
} from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { MessageService } from "@openng/optimus-ui/api";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { injectInfiniteQuery } from "@tanstack/angular-query";
import { take } from "rxjs";

import { CancellableDragDirective } from "#app/shared/ui/cancellable-drag";
import { injectInteraction } from "#app/shared/model/interaction";
import { injectInteractionDialogService } from "#app/shared/ui/interaction-dialog";
import {
    ArchiveCardComponent,
    ArchiveCollectionQuery,
    ArchiveListItemComponent,
    type ArchiveScope,
    ArchiveSortSchema,
    type ArchiveType,
    archivePrefetchConfig,
    getArchiveIconPath,
    mergeArchiveList,
} from "#app/entities/archive";
import { AttachArchiveDialogComponent } from "#app/features/attach-archive";
import { CreateArchiveDialogComponent } from "#app/features/create-archive";
import { DeleteArchiveDialogComponent } from "#app/features/delete-archive";
import { ReorderArchiveComponent } from "#app/features/reorder-archive";
import { UploadDropDirective, UploadPlanComponent } from "#app/features/upload-file";
import { SelectionStore } from "#app/shared/model/selection-store";
import { MarqueeSelectionDirective } from "#app/shared/ui/marquee-selection";
import { OverlayCoordinatorService } from "#app/shared/ui/overlay-panel";

import type {
    ArchiveLoadMode,
    ArchiveViewMode,
} from "../model/archive-collection.types";
import { ArchiveCollectionToolbarComponent } from "./archive-collection-toolbar/archive-collection-toolbar.component";

@Component({
    selector: "widget-archive-collection",
    imports: [
        ArchiveImpressionDirective,
        CancellableDragDirective,
        ReorderArchiveComponent,
        ArchiveCardComponent,
        ArchiveListItemComponent,
        UploadDropDirective,
        UploadPlanComponent,
        MarqueeSelectionDirective,
        ArchiveCollectionToolbarComponent,
        CdkDrag,
        CdkDragPlaceholder,
        CdkDragPreview,
        CdkScrollable,
        CdkDropList,
    ],
    templateUrl: "./archive-collection.component.html",
    styleUrl: "./archive-collection.component.scss",
    providers: [
        OverlayCoordinatorService,
        DialogService,
        MessageService,
        {
            provide: SelectionStore,
            useFactory: () =>
                inject(SelectionStore, { skipSelf: true, optional: true }) ?? new SelectionStore(),
        },
    ],
})
export class ArchiveCollectionComponent {
    private readonly archiveCollectionQuery = inject(ArchiveCollectionQuery);
    private readonly dialogService = injectInteractionDialogService();
    private readonly destroyRef = inject(DestroyRef);
    private readonly host = inject(ElementRef<HTMLElement>).nativeElement;
    private readonly cardList = viewChildren(ArchiveCardComponent);
    private readonly listItemList = viewChildren(ArchiveListItemComponent);
    private anchorId?: string;
    private readonly menu = viewChild.required<ElementRef<HTMLDialogElement>>("itemMenu");
    protected readonly menuItem = signal<{ id: string; type: ArchiveType } | null>(null);
    protected navigateFromMenu(path: string[], queryParams: Record<string, string>) {
        this.menu().nativeElement.close();
        void this.injector.get(Router).navigate(path, { queryParams });
    }
    private openItemMenu(event: Event) {
        if (
            this.selectionMode() ||
            !(event instanceof MouseEvent) ||
            !(event.target instanceof Element)
        )
            return false;
        const target = event.target.closest<HTMLElement>("[data-interaction-item]");
        if (!target || !this.host.contains(target)) return false;
        const archive = this.archiveList().find(
            (item) => item.archive.id === target.dataset["interactionItem"],
        )?.archive;
        if (!archive) return false;
        this.menuItem.set(archive);
        const menu = this.menu().nativeElement;
        menu.style.left = `${Math.max(0, Math.min(event.clientX, window.innerWidth - 250))}px`;
        menu.style.top = `${Math.max(0, Math.min(event.clientY, window.innerHeight - 180))}px`;
        menu.showModal();
        return true;
    }
    private readonly marquee = viewChild(MarqueeSelectionDirective);
    readonly selection = inject(SelectionStore);
    protected readonly getArchiveIconPath = getArchiveIconPath;

    // Keep toolbar wrapping and live-region announcements stable until release.
    protected readonly toolbarSelectionCount = linkedSignal({
        source: () => (this.marquee()?.active() ? null : this.selection.selectedCount()),
        computation: (count, previous): number => count ?? previous?.value ?? 0,
    });

    readonly scope = input.required<ArchiveScope>();
    readonly canAttachChildren = input(true);

    readonly prefetchPageCount = input(archivePrefetchConfig.pageCount);
    readonly selectionMode = input(false);
    readonly selectedIdSet = input<ReadonlySet<string>>();

    readonly archiveClick = output<string>();
    readonly archiveDoubleClick = output<string>();
    readonly archiveMiddleClick = output<string>();

    protected readonly viewMode = signal<ArchiveViewMode>("grid");
    protected readonly columnCount = signal(6);
    protected readonly archiveTypeList = signal<ArchiveType[]>([]);
    protected readonly searchQuery = signal("");
    protected readonly loadMode = signal<ArchiveLoadMode>("pagination");
    protected readonly sortList = signal(ArchiveSortSchema.parse(undefined));
    protected readonly isDraggingFiles = signal(false);
    protected readonly isDraggingArchive = signal(false);

    private readonly injector = inject(Injector);
    private pendingDirection: "previous" | "next" | undefined;
    private activeDirection: "previous" | "next" | undefined;
    private readonly viewport = viewChild<ElementRef<HTMLElement>>("viewport");
    private readonly reorder = viewChild(ReorderArchiveComponent);

    private readonly baseFilter = computed(() => ({
        scope: this.scope(),
        archiveType: [...this.archiveTypeList()].sort(),
        pageSize: 30,
        search: this.searchQuery().trim(),
        include: { currentFile: true },
    }));

    protected readonly displayContext = computed(() => JSON.stringify(this.baseFilter()));
    protected readonly filter = computed(() => ({
        ...this.baseFilter(),
        sort: this.sortList(),
    }));

    private readonly maxPages = computed(() => (this.loadMode() === "pagination" ? 1 : 5));

    protected readonly collectionQuery = injectInfiniteQuery(() =>
        this.archiveCollectionQuery.infiniteCollection(
            this.filter(),
            this.maxPages(),
            this.loadMode() === "infinite" ? this.prefetchPageCount() : 0,
        ),
    );

    private readonly loadedList = computed(() =>
        mergeArchiveList(this.collectionQuery.data()?.pages),
    );

    // Round cumulative boundaries so consecutive numbered pages share an
    // exact cut point, even when a row spans two API pages.
    private readonly gridRange = computed(() => {
        const count = this.loadedList().length;
        const pagination = this.collectionQuery.data()?.pages[0]?.pagination;
        if (this.viewMode() !== "grid" || !pagination) return { start: 0, extra: 0 };

        const columns = this.columnCount();
        const offset =
            this.loadMode() === "pagination" ? (this.page() - 1) * pagination.pageSize : 0;
        const padding = (size: number) => (columns - (size % columns)) % columns;
        return {
            start: padding(offset),
            extra: this.collectionQuery.hasNextPage() ? padding(offset + count) : 0,
        };
    });

    private readonly needsNextRow = computed(() => this.gridRange().extra > 0);

    protected readonly nextRowPage = resource({
        params: () => {
            if (!this.needsNextRow() || this.reorder()?.active()) return undefined;
            const cursor = this.collectionQuery.data()?.pages.at(-1)?.pagination.nextCursor;
            if (!cursor) return undefined;
            return {
                cursor,
                filter: this.filter(),
                maxPages: this.maxPages(),
                updatedAt: this.collectionQuery.dataUpdatedAt(),
            };
        },
        loader: ({ params }) =>
            this.archiveCollectionQuery.loadNextArchivePage(
                params.filter,
                params.maxPages,
                params.cursor,
            ),
    });

    private readonly rowPage = computed(() =>
        this.nextRowPage.hasValue() ? this.nextRowPage.value() : undefined,
    );

    private readonly resultList = computed(() => {
        const { start, extra } = this.gridRange();
        const archiveList = this.loadedList();
        const nextPage = this.rowPage();
        if (!extra || !nextPage) return start ? archiveList.slice(start) : archiveList;
        return mergeArchiveList([{ archiveList }, nextPage]).slice(
            start,
            archiveList.length + extra,
        );
    });

    protected readonly canLoadNext = computed(() => {
        if (!this.collectionQuery.hasNextPage()) return false;
        if (this.loadMode() === "pagination") return this.page() < this.totalPage();
        const nextPage = this.rowPage();
        return (
            !nextPage ||
            nextPage.pagination.hasNextPage ||
            nextPage.archiveList.length > this.gridRange().extra
        );
    });

    // Keep keyed cards (and their open overlays) mounted during a sort change.
    // Only retain rows for rendering. Pagination always reads the new query.
    readonly archiveList = linkedSignal({
        source: () => ({
            filter: this.baseFilter(),
            mode: this.loadMode(),
            pending: this.collectionQuery.isPending(),
            list: this.resultList(),
        }),
        computation: (
            { filter, mode, pending, list },
            previous,
        ): ReturnType<typeof this.resultList> =>
            pending && previous?.source.filter === filter && previous.source.mode === mode
                ? previous.value
                : list,
    }).asReadonly();
    readonly isEmpty = computed(() => !this.reorder()?.active() && this.archiveList().length === 0);
    readonly totalPage = computed(() => {
        const pagination = this.collectionQuery.data()?.pages[0]?.pagination;
        if (!pagination?.total) return 0;
        const columns = this.viewMode() === "grid" ? this.columnCount() : 1;
        const lastRowStart = Math.floor((pagination.total - 1) / columns) * columns;
        return Math.floor(lastRowStart / pagination.pageSize) + 1;
    });

    protected readonly page = linkedSignal({
        source: () => this.collectionQuery.data()?.pages[0]?.pagination.hasPreviousPage,
        computation: (hasPrevious, previous): number => (hasPrevious ? (previous?.value ?? 1) : 1),
    });
    protected readonly isLoading = computed(
        () => this.collectionQuery.isFetching() || !!this.reorder()?.preparing(),
    );

    constructor() {
        // The detail page projects the collection only while the children tab is visible.
        const active = () =>
            this.host.isConnected && !this.reorder()?.active() && !this.isDraggingFiles();
        injectInteraction({
            kind: "collection",
            active,
            handlers: {
                CONTEXT_MENU: (event) => this.openItemMenu(event),
                SELECT_ALL: () => {
                    const idList = this.archiveList().map((item) => item.archive.id);
                    if (!idList.length) return false;
                    this.selection.setSelected(idList);
                    this.anchorId = idList[0];
                    return true;
                },
                TOGGLE_SELECTION: (event) => this.selectItem(event, false),
                SELECT_RANGE: (event) => this.selectItem(event, true),
                TOGGLE_PREVIEW: () => this.showPreview(),
                DELETE_SELECTION: () => {
                    if (!this.selection.hasSelection() || this.selectionMode()) return false;
                    this.onDeleteSelection();
                    return true;
                },
                RENAME_ARCHIVE: () => {
                    if (!this.selection.hasExactlyOneSelected() || this.selectionMode())
                        return false;
                    window.alert("目前無法儲存 Archive 名稱，暫時不支援重新命名。");
                    return true;
                },
            },
        });
        injectInteraction(
            {
                kind: "selection",
                active,
                handlers: { CANCEL_CURRENT_ACTION: () => this.selection.clearSelection() },
            },
            this.selection.hasSelection,
        );

        // Keep the existing input for hosts that supply selection snapshots.
        effect(() => {
            const externalSet = this.selectedIdSet();
            if (externalSet && externalSet !== untracked(this.selection.selectedIdSet)) {
                this.selection.setSelected([...externalSet]);
            }
        });

        let previousScope: string | undefined;
        effect(() => {
            const scope = this.scope();
            const key = scope.type === "ROOT" ? scope.type : scope.parentId;
            if (previousScope !== undefined && previousScope !== key) {
                untracked(() => this.marquee()?.cancel());
                this.selection.clearSelection();
                this.anchorId = undefined;
            }
            previousScope = key;
        });

        // A column change can move the entire final page into the preceding row.
        effect(() => {
            if (
                this.loadMode() === "pagination" &&
                this.page() > this.totalPage() &&
                this.totalPage() > 0 &&
                !this.collectionQuery.isError() &&
                !this.isLoading()
            ) {
                untracked(() => void this.previousPage());
            }
        });

        effect(() => {
            this.filter();
            this.loadMode();
            this.pendingDirection = undefined;
            this.activeDirection = undefined;
            const viewport = this.viewport()?.nativeElement;
            if (viewport) viewport.scrollTop = 0;
        });
    }

    protected onArchiveClick(id: string) {
        this.anchorId = id;
        this.archiveClick.emit(id);
    }

    private selectItem(event: Event, range: boolean) {
        const element =
            event.target instanceof Element
                ? event.target.closest<HTMLElement>("[data-interaction-item]")
                : null;
        const id = element?.dataset["interactionItem"];
        if (!element || !this.host.contains(element) || !id) return false;
        if (!range) {
            this.anchorId = id;
            this.selection.toggleSelect(id);
            return true;
        }
        const idList = this.archiveList().map((item) => item.archive.id);
        const index = idList.indexOf(id);
        if (index === -1) return false;
        const anchor = idList.indexOf(this.anchorId ?? this.selection.singleSelectedId() ?? "");
        if (anchor === -1) this.anchorId = id;
        const start = anchor === -1 ? index : anchor;
        this.selection.setSelected(
            idList.slice(Math.min(start, index), Math.max(start, index) + 1),
        );
        return true;
    }

    private showPreview() {
        const id = this.selection.singleSelectedId() ?? this.anchorId;
        const itemList = this.viewMode() === "grid" ? this.cardList() : this.listItemList();
        return itemList.find((item) => item.item().archive.id === id)?.showPreview() ?? false;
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

    protected onCollectionScroll(viewport: HTMLElement, edge?: "top" | "bottom"): void {
        this.pendingDirection = undefined;
        if (
            this.loadMode() !== "infinite" ||
            this.collectionQuery.isError() ||
            this.reorder()?.active()
        )
            return;
        if (
            edge !== "bottom" &&
            viewport.scrollTop <= 80 &&
            this.collectionQuery.hasPreviousPage()
        ) {
            void this.previousPage();
        } else if (
            edge !== "top" &&
            viewport.scrollHeight - viewport.scrollTop - viewport.clientHeight <= 80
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
        const direction = previous ? "previous" : "next";
        if (this.activeDirection) {
            this.pendingDirection = direction !== this.activeDirection ? direction : undefined;
            return;
        }
        if (
            this.isLoading() ||
            (previous ? !this.collectionQuery.hasPreviousPage() : !this.canLoadNext())
        )
            return;
        const filter = this.filter();
        const mode = this.loadMode();
        const viewport = this.viewport()?.nativeElement;
        if (!viewport) return;
        this.activeDirection = direction;
        const initialScrollTop = viewport.scrollTop;
        const top = viewport.getBoundingClientRect().top;
        const anchor =
            mode === "infinite"
                ? Array.from(viewport.querySelectorAll(".archive-collection__drag-item")).find(
                      (item) => item.getBoundingClientRect().bottom > top,
                  )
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

        if (filter !== this.filter() || mode !== this.loadMode()) return;
        if (result.isError || !result.data || mode === "pagination") {
            this.activeDirection = undefined;
            this.pendingDirection = undefined;
            if (result.isSuccess && mode === "pagination") {
                this.page.set(Math.max(1, currentPage + (previous ? -1 : 1)));
                viewport.scrollTop = 0;
            }
            return;
        }

        // Preserve scrolling performed while the network request was pending.
        const scrollDelta = viewport.scrollTop - initialScrollTop;
        afterNextRender(
            () => {
                if (filter !== this.filter() || mode !== this.loadMode()) return;
                if (anchor?.isConnected && offset !== undefined) {
                    viewport.scrollTop += anchor.getBoundingClientRect().top - offset + scrollDelta;
                }
                this.activeDirection = undefined;
                if (this.pendingDirection) this.onCollectionScroll(viewport);
            },
            { injector: this.injector },
        );
    }

    protected onCreateArchive(): void {
        this.dialogService.open(CreateArchiveDialogComponent, {
            header: "建立 Archive",
            width: "40rem",
            modal: true,
        });
    }

    protected async openConceptSetEditor(): Promise<void> {
        const archiveIdList = this.selection.selectedIdList();
        const { ConceptSetEditorComponent } = await import("#app/widgets/concept-set-editor");
        if (this.destroyRef.destroyed || !archiveIdList.length) return;
        this.dialogService.open(ConceptSetEditorComponent, {
            header: "概念集合編輯器",
            width: "96vw",
            modal: true,
            closeOnEscape: false,
            closable: false,
            dismissableMask: false,
            inputValues: { archiveIdList },
        });
    }

    protected onDeleteSelection(): void {
        const scope = this.scope();
        const selectedSet = this.selection.selectedIdSet();
        const dialog = this.dialogService.open(DeleteArchiveDialogComponent, {
            header: "刪除 Archive",
            width: "32rem",
            modal: true,
            inputValues: {
                parent:
                    scope.type === "ROOT" ? scope : { type: "ARCHIVE", archiveId: scope.parentId },
                archiveIdList: [...selectedSet],
            },
        });
        dialog?.onClose
            .pipe(take(1), takeUntilDestroyed(this.destroyRef))
            .subscribe((result: { deleted?: boolean } | undefined) => {
                if (result?.deleted && this.selection.selectedIdSet() === selectedSet) {
                    this.selection.clearSelection();
                }
            });
    }

    protected onAddTo(): void {
        const childArchiveIdList = this.selection.selectedIdList();
        if (!childArchiveIdList.length) return;
        this.dialogService.open(AttachArchiveDialogComponent, {
            header: "加入至…",
            width: "40rem",
            modal: true,
            inputValues: { target: { childArchiveIdList } },
        });
    }

    protected onAttachArchive(): void {
        const scope = this.scope();
        const parent =
            scope.type === "ROOT" ? scope : { type: "ARCHIVE", archiveId: scope.parentId };
        this.dialogService.open(AttachArchiveDialogComponent, {
            header: "加入既有子項目",
            width: "40rem",
            modal: true,
            inputValues: { target: { parent } },
        });
    }
}
