import {
    computed,
    Directive,
    inject,
    input,
    linkedSignal,
    output,
    signal,
} from "@angular/core";
import { injectInfiniteQuery, injectQuery } from "@tanstack/angular-query";

import { getArchiveIconPath } from "../../lib/archive-icon";
import { getArchiveImageUrl } from "../../lib/archive-image";
import { mergeArchiveList } from "../../lib/merge-archive-list";
import {
    type ArchiveListItem,
    ArchiveTypeSchema,
} from "../../model/archive.schema";
import { ArchivePreviewQuery } from "../../query/archive-preview.query";

@Directive()
export abstract class ArchiveItemView {
    private readonly previewQuery = inject(ArchivePreviewQuery);

    readonly item = input.required<ArchiveListItem>();
    readonly selected = input(false);
    readonly overlayDisabled = input(false);

    readonly archiveClick = output<string>();
    readonly archiveDoubleClick = output<string>();
    readonly archiveMiddleClick = output<string>();

    protected readonly archive = computed(() => this.item().archive);
    protected readonly iconPath = computed(() =>
        getArchiveIconPath(this.archive().type),
    );
    protected readonly isPreviewOpen = signal(false);
    private readonly isFileContainer = computed(
        () => this.archive().type === ArchiveTypeSchema.enum.FILE_CONTAINER,
    );

    private readonly coverQuery = injectQuery(() => ({
        ...this.previewQuery.cover(this.archive().id),
        enabled: !this.isFileContainer(),
    }));

    private readonly previewCollection = injectInfiniteQuery(() => ({
        ...this.previewQuery.collection(this.archive().id),
        enabled: this.isPreviewOpen() && !this.isFileContainer(),
    }));

    protected readonly coverFileId = computed(() =>
        this.isFileContainer()
            ? this.item().currentFileId
            : (this.coverQuery.data()?.archiveList[0]?.currentFileId ?? null),
    );
    protected readonly coverErrorId = signal<string | null>(null);
    protected readonly coverUrl = computed(() =>
        getArchiveImageUrl(this.coverFileId(), this.coverErrorId()),
    );

    private readonly previewList = computed(() => {
        const itemList = this.isFileContainer()
            ? [this.item()]
            : mergeArchiveList(this.previewCollection.data()?.pages);
        return itemList.filter((item) => item.currentFileId != null);
    });

    private readonly selectedId = linkedSignal({
        source: this.previewList,
        computation: (itemList, previous): string | null =>
            itemList.find((item) => item.archive.id === previous?.value)
                ?.archive.id ??
            itemList[0]?.archive.id ??
            null,
    });
    private readonly previewIndex = computed(() =>
        this.previewList().findIndex(
            (item) => item.archive.id === this.selectedId(),
        ),
    );
    private readonly previewItem = computed(
        () => this.previewList()[this.previewIndex()],
    );
    protected readonly previewName = computed(
        () => this.previewItem()?.archive.name ?? null,
    );
    protected readonly previewFileId = computed(
        () => this.previewItem()?.currentFileId ?? null,
    );
    protected readonly previewErrorId = signal<string | null>(null);
    protected readonly previewUrl = computed(() =>
        getArchiveImageUrl(this.previewFileId(), this.previewErrorId()),
    );

    protected async onPreviewWheel(event: WheelEvent): Promise<void> {
        const itemList = this.previewList();
        const direction = Math.sign(event.deltaY);
        if (!direction || !this.isPreviewOpen() || !itemList.length) return;
        if (itemList.length === 1 && !this.previewCollection.hasNextPage())
            return;

        event.preventDefault();
        if (this.previewCollection.isFetching()) return;
        const index = this.previewIndex();
        if (direction > 0 && index === itemList.length - 1) {
            const archiveId = this.archive().id;
            // A page can contain only duplicates or entries without a current file.
            while (this.previewCollection.hasNextPage()) {
                const result = await this.previewCollection.fetchNextPage({
                    cancelRefetch: false,
                });
                if (
                    result.isError ||
                    !result.data ||
                    this.archive().id !== archiveId ||
                    !this.isPreviewOpen()
                )
                    return;
                if (
                    this.previewList().length > itemList.length ||
                    !result.hasNextPage
                )
                    break;
            }
        }

        const nextList = this.previewList();
        if (!nextList.length) return;
        const nextIndex =
            (index + direction + nextList.length) % nextList.length;
        this.selectedId.set(nextList[nextIndex].archive.id);
    }
}
