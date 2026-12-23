import type { CdkDragDrop } from "@angular/cdk/drag-drop";
import { HttpErrorResponse } from "@angular/common/http";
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

import { injectInteraction } from "#app/shared/model/interaction";
import {
    type ArchiveCollectionFilter,
    ArchiveCollectionQuery,
} from "#app/entities/archive";
import type { PostApiV1ArchiveQuery200Output } from "#app/shared/api/generated-zod/model";
import {
    ArchiveOrderUnconfirmedError,
    injectReorderArchiveMutation,
} from "../mutation/reorder-archive.mutation";
import { moveArchiveGroup } from "./move-archive-group";

type ArchiveItem =
    PostApiV1ArchiveQuery200Output["data"]["archiveList"][number];

interface OrderSnapshot {
    revision: string;
    idList: string[];
    itemMap: Map<string, ArchiveItem>;
}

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
    readonly selectedIdSet = input<ReadonlySet<string>>(new Set());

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
    private readonly snapshot = linkedSignal({
        source: this.filter,
        computation: (): OrderSnapshot | null => null,
    });
    private readonly orderedIdList = linkedSignal(
        () => this.snapshot()?.idList ?? [],
    );
    readonly active = computed(() => this.snapshot() !== null);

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

    readonly archiveList = computed(() => {
        const snapshot = this.snapshot();
        return snapshot
            ? this.orderedIdList().map((id) => snapshot.itemMap.get(id)!)
            : [];
    });
    protected readonly changed = computed(() => {
        const original = this.snapshot()?.idList;
        return (
            !!original &&
            this.orderedIdList().some((id, index) => id !== original[index])
        );
    });

    constructor() {
        const confirmLeave = () => !this.saving() && (!this.changed() || window.confirm("確定捨棄未儲存的 Archive 排序？"));
        injectInteraction({
            kind: "panel",
            dirty: () => this.changed() || this.saving(),
            canLeave: confirmLeave,
            handlers: {
                CANCEL_CURRENT_ACTION: () => {
                    if (!confirmLeave()) return false;
                    this.cancel();
                    return true;
                },
            },
        }, this.active);
    }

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
            const idList = order.data.orderedChildIdList;
            const cursorSet = new Set<string>();
            let result = await this.fullQuery.refetch();
            while (
                isCurrent() &&
                result.isSuccess &&
                result.data.pages.at(-1)?.pagination.hasNextPage
            ) {
                const cursor = result.data.pages.at(-1)?.pagination.nextCursor;
                if (
                    !cursor ||
                    cursorSet.has(cursor) ||
                    result.data.pages.length >= idList.length
                ) {
                    this.error.set("分頁資料不完整，請重新載入後再試。");
                    return;
                }
                cursorSet.add(cursor);
                result = await this.fullQuery.fetchNextPage({
                    cancelRefetch: false,
                });
            }
            if (!isCurrent()) return;
            if (!result.isSuccess) {
                this.error.set("無法載入完整清單，請重試。");
                return;
            }
            const pageList = result.data.pages;
            const itemList = pageList.flatMap((page) => page.archiveList);
            const itemMap = new Map(
                itemList.map((item) => [item.archive.id, item]),
            );
            if (
                !idList.length ||
                pageList[0]?.pagination.hasPreviousPage ||
                pageList.at(-1)?.pagination.hasNextPage ||
                pageList.some(
                    (page) =>
                        page.pagination.total !== idList.length ||
                        page.pagination.hasNextPage !==
                            !!page.pagination.nextCursor,
                ) ||
                itemMap.size !== idList.length ||
                itemList.length !== idList.length ||
                itemList.some(
                    (item, index) => item.archive.id !== idList[index],
                )
            ) {
                this.error.set("清單與排列順序不一致，請重新載入後再試。");
                return;
            }
            if ([...this.selectedIdSet()].some((id) => !itemMap.has(id))) {
                this.error.set("選取項目已不在此集合，請清除選取後重試。");
                return;
            }
            // A cache reset or graph notification must not change indices during a drag.
            this.snapshot.set({
                idList,
                itemMap,
                revision: order.data.collectionRevision,
            });
        } finally {
            this.preparing.set(false);
        }
    }

    drop(event: CdkDragDrop<unknown>): void {
        if (
            !event.isPointerOverContainer ||
            event.previousContainer !== event.container ||
            event.item.data !== this.orderedIdList()[event.previousIndex]
        )
            return;
        this.move(event.previousIndex, event.currentIndex);
    }

    move(previousIndex: number, currentIndex: number): void {
        if (!this.active() || this.saving()) return;
        this.orderedIdList.update((list) =>
            moveArchiveGroup(
                list,
                this.selectedIdSet(),
                previousIndex,
                currentIndex,
            ),
        );
    }

    protected cancel(): void {
        this.snapshot.set(null);
        this.error.set(null);
    }

    protected save(): void {
        const snapshot = this.snapshot();
        if (!snapshot || !this.changed() || this.saving()) return;
        const filter = this.filter();
        this.error.set(null);
        this.mutation.mutate(
            {
                parent: this.parent(),
                expectedCollectionRevision: snapshot.revision,
                orderedArchiveIdList: this.orderedIdList(),
            },
            {
                onSuccess: () => {
                    if (filter === this.filter()) this.cancel();
                },
                onError: (error) => {
                    if (filter !== this.filter()) return;
                    this.cancel();
                    if (error instanceof ArchiveOrderUnconfirmedError) {
                        this.error.set(
                            "已送出排序，但尚未確認結果。請重新載入清單後確認。",
                        );
                        return;
                    }
                    this.error.set(
                        error instanceof HttpErrorResponse &&
                            error.status === 409
                            ? "集合已變更，請依最新順序重新操作。"
                            : "無法儲存排列順序，請確認最新清單後重試。",
                    );
                },
            },
        );
    }
}
