import { moveItemInArray } from "@angular/cdk/drag-drop";
import {
    Component,
    computed,
    DestroyRef,
    inject,
    input,
    linkedSignal,
    signal,
} from "@angular/core";
import { injectInfiniteQuery, injectQuery } from "@tanstack/angular-query";

import {
    type ArchiveCollectionFilter,
    ArchiveCollectionQuery,
    mergeArchiveList,
} from "#app/entities/archive";
import { injectReorderArchiveMutation } from "../mutation/reorder-archive.mutation";

@Component({
    selector: "feature-reorder-archive",
    templateUrl: "./reorder-archive.component.html",
})
export class ReorderArchiveComponent {
    private readonly collection = inject(ArchiveCollectionQuery);
    private readonly destroyRef = inject(DestroyRef);
    private readonly mutation = injectReorderArchiveMutation();

    readonly filter = input.required<ArchiveCollectionFilter>();
    readonly disabled = input(false);

    private readonly parent = computed(() => {
        const scope = this.filter().scope;
        return scope.type === "ROOT"
            ? scope
            : { type: "ARCHIVE" as const, archiveId: scope.parentId };
    });

    private readonly orderQuery = injectQuery(() => ({
        ...this.collection.orderList({ parent: this.parent() }),
        enabled: false,
    }));
    private readonly fullQuery = injectInfiniteQuery(() => ({
        ...this.collection.infiniteCollection(this.filter()),
        enabled: false,
    }));

    readonly preparing = signal(false);
    readonly saving = this.mutation.isPending;
    protected readonly error = linkedSignal({
        source: this.filter,
        computation: (): string | null => null,
    });
    private readonly originalIdList = linkedSignal({
        source: this.filter,
        computation: (): string[] | null => null,
    });
    private readonly orderedIdList = linkedSignal(
        () => this.originalIdList() ?? [],
    );
    readonly active = computed(() => this.originalIdList() !== null);

    readonly canStart = computed(() => {
        const { search, archiveType, sort } = this.filter();
        return (
            !this.disabled() &&
            !this.active() &&
            !this.preparing() &&
            !this.saving() &&
            !search?.trim() &&
            !archiveType?.length &&
            sort?.length === 1 &&
            sort[0].field === "position" &&
            sort[0].direction === "asc"
        );
    });

    private readonly archiveMap = computed(() => {
        const itemList = mergeArchiveList(this.fullQuery.data()?.pages);
        return new Map(itemList.map((item) => [item.archive.id, item]));
    });

    readonly archiveList = computed(() => {
        const itemMap = this.archiveMap();
        return this.orderedIdList()
            .map((id) => itemMap.get(id))
            .filter((item) => item !== undefined);
    });
    protected readonly changed = computed(() => {
        const original = this.originalIdList();
        return (
            !!original &&
            this.orderedIdList().some((id, index) => id !== original[index])
        );
    });

    async start(): Promise<void> {
        if (!this.canStart()) return;
        const filter = this.filter();
        const isCurrent = () =>
            !this.destroyRef.destroyed && filter === this.filter();
        this.preparing.set(true);
        this.error.set(null);
        try {
            const order = await this.orderQuery.refetch();
            if (!isCurrent()) return;
            if (!order.isSuccess) {
                this.error.set("無法取得排列順序，請重試。");
                return;
            }
            // Manual ordering must cover every child, including pages outside the visible window.
            let result = await this.fullQuery.refetch();
            while (
                isCurrent() &&
                result.isSuccess &&
                result.data.pages.at(-1)?.pagination.nextCursor
            ) {
                result = await this.fullQuery.fetchNextPage({
                    cancelRefetch: false,
                });
            }
            if (!isCurrent()) return;
            if (!result.isSuccess) {
                this.error.set("無法載入完整清單，請重試。");
                return;
            }
            const itemList = mergeArchiveList(result.data.pages);
            const idList = order.data.orderedChildIdList;
            if (
                itemList.length !== idList.length ||
                itemList.some(
                    (item, index) => item.archive.id !== idList[index],
                )
            ) {
                this.error.set("清單與排列順序不一致，請重新載入後再試。");
                return;
            }
            this.originalIdList.set([...idList]);
        } finally {
            this.preparing.set(false);
        }
    }

    move(previousIndex: number, currentIndex: number): void {
        if (!this.active() || this.saving() || previousIndex === currentIndex)
            return;
        const nextList = [...this.orderedIdList()];
        moveItemInArray(nextList, previousIndex, currentIndex);
        this.orderedIdList.set(nextList);
    }

    protected cancel(): void {
        this.originalIdList.set(null);
        this.error.set(null);
    }

    protected save(): void {
        if (!this.changed() || this.saving()) return;
        const filter = this.filter();
        this.error.set(null);
        this.mutation.mutate(
            {
                parent: this.parent(),
                orderedArchiveIdList: this.orderedIdList(),
            },
            {
                onSuccess: () => {
                    if (filter === this.filter()) this.cancel();
                },
                onError: () => {
                    if (filter === this.filter())
                        this.error.set("無法儲存排列順序，請重試。");
                },
            },
        );
    }
}
