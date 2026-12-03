import type { ArchiveType } from "@akigumo/contracts";

import {
    Component,
    computed,
    inject,
    input,
    output,
    signal,
} from "@angular/core";
import {
    injectInfiniteQuery,
    injectQuery,
} from "@tanstack/angular-query-experimental";

import {
    ArchiveCardComponent,
    ArchiveListItemComponent,
    ArchiveQuery,
} from "#app/entities/archive";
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
    ],
    templateUrl: "./archive-collection.component.html",
    styleUrl: "./archive-collection.component.scss",
    providers: [uploadProviders, OverlayCoordinatorService],
})
export class ArchiveCollectionComponent {
    private readonly archiveQuery = inject(ArchiveQuery);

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

    protected readonly page = signal(1);
    protected readonly pageSize = signal(30);
    protected readonly isDraggingFiles = signal(false);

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

    readonly isEmpty = computed(() => this.archiveList().length === 0);

    readonly totalPage = computed(
        () => this.collectionQuery.data()?.pagination.totalPage ?? 1,
    );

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
}
