import {
    computed,
    inject,
    linkedSignal,
    type Signal,
    signal,
} from "@angular/core";
import { injectInfiniteQuery, injectQuery } from "@tanstack/angular-query";

import { getArchiveImageUrl } from "../../lib/archive-image";
import { mergeArchiveList } from "../../lib/merge-archive-list";
import {
    type ArchiveListItem,
    ArchiveTypeSchema,
} from "../../model/archive.schema";
import { ArchivePreviewQuery } from "../../query/archive-preview.query";

export function injectArchivePreviewModel(item: Signal<ArchiveListItem>) {
    const previewQuery = inject(ArchivePreviewQuery);

    const archiveId = computed(() => item().archive.id);
    const isFileContainer = computed(
        () => item().archive.type === ArchiveTypeSchema.enum.FILE_CONTAINER,
    );
    const isOpen = signal(false);

    const coverQuery = injectQuery(() => ({
        ...previewQuery.cover(archiveId()),
        enabled: !isFileContainer(),
    }));
    const previewCollection = injectInfiniteQuery(() => ({
        ...previewQuery.collection(archiveId()),
        enabled: isOpen() && !isFileContainer(),
    }));

    const coverFileId = computed(() =>
        isFileContainer()
            ? item().currentFileId
            : (coverQuery.data()?.archiveList[0]?.currentFileId ?? null),
    );
    const coverErrorId = signal<string | null>(null);
    const coverUrl = computed(() =>
        getArchiveImageUrl(coverFileId(), coverErrorId()),
    );

    const previewList = computed(() => {
        const itemList = isFileContainer()
            ? [item()]
            : mergeArchiveList(previewCollection.data()?.pages);
        return itemList.filter((entry) => entry.currentFileId != null);
    });
    const selectedId = linkedSignal({
        source: previewList,
        computation: (itemList, previous): string | null =>
            itemList.find((entry) => entry.archive.id === previous?.value)
                ?.archive.id ??
            itemList[0]?.archive.id ??
            null,
    });
    const previewIndex = computed(() =>
        previewList().findIndex((entry) => entry.archive.id === selectedId()),
    );
    const previewItem = computed(() => previewList()[previewIndex()]);
    const name = computed(() => previewItem()?.archive.name ?? null);
    const previewFileId = computed(() => previewItem()?.currentFileId ?? null);
    const previewErrorId = signal<string | null>(null);
    const url = computed(() =>
        getArchiveImageUrl(previewFileId(), previewErrorId()),
    );

    const canNavigate = computed(() => {
        if (!isOpen()) return false;
        const count = previewList().length;
        return count > 1 || (count === 1 && previewCollection.hasNextPage());
    });

    async function movePreview(direction: -1 | 1): Promise<void> {
        if (!canNavigate() || previewCollection.isFetching()) return;
        const index = previewIndex();
        const count = previewList().length;
        if (direction > 0 && index === count - 1) {
            const initialArchiveId = archiveId();
            // A page can contain only duplicates or entries without a current file.
            while (previewCollection.hasNextPage()) {
                const result = await previewCollection.fetchNextPage({
                    cancelRefetch: false,
                });
                if (
                    result.isError ||
                    !result.data ||
                    archiveId() !== initialArchiveId ||
                    !isOpen()
                )
                    return;
                if (previewList().length > count || !result.hasNextPage) break;
            }
        }

        const nextList = previewList();
        if (!nextList.length) return;
        const nextIndex =
            (index + direction + nextList.length) % nextList.length;
        selectedId.set(nextList[nextIndex].archive.id);
    }

    return {
        coverUrl,
        name,
        url,
        canNavigate,
        movePreview,
        open: () => isOpen.set(true),
        close: () => isOpen.set(false),
        markCoverError: () => coverErrorId.set(coverFileId()),
        markPreviewError: () => previewErrorId.set(previewFileId()),
    };
}
