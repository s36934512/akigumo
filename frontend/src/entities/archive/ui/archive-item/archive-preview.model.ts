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
import { getArchiveCursor } from "../../query/archive-prefetch.query";
import { ArchivePreviewQuery } from "../../query/archive-preview.query";

export function injectArchivePreviewModel(item: Signal<ArchiveListItem>) {
    const previewQuery = inject(ArchivePreviewQuery);

    const archiveId = computed(() => item().archive.id);
    const isFileContainer = computed(
        () => item().archive.type === ArchiveTypeSchema.enum.FILE_CONTAINER,
    );
    const isOpen = signal(false);
    let openSession = 0;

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
    type PreviewItem = ReturnType<typeof previewList>[number];
    let pendingMove: Promise<void> | undefined;
    const previewItem = linkedSignal({
        source: () => ({ fileList: previewList(), parentId: archiveId() }),
        computation: (
            { fileList, parentId },
            previous,
        ): PreviewItem | undefined => {
            const selected =
                previous?.source.parentId === parentId
                    ? previous.value
                    : undefined;
            // Keep the displayed file stable while a wrap crosses the entire window.
            return (
                fileList.find(
                    (entry) => entry.archive.id === selected?.archive.id,
                ) ??
                (pendingMove ? selected : undefined) ??
                fileList[0]
            );
        },
    });
    const name = computed(() => previewItem()?.archive.name ?? null);
    const previewFileId = computed(() => previewItem()?.currentFileId ?? null);
    const previewErrorId = signal<string | null>(null);
    const url = computed(() =>
        getArchiveImageUrl(previewFileId(), previewErrorId()),
    );

    const canNavigate = computed(
        () =>
            isOpen() &&
            !isFileContainer() &&
            (previewList().length > 1 ||
                previewCollection.hasNextPage() ||
                previewCollection.hasPreviousPage()),
    );

    function getBoundaryCursor(direction: -1 | 1) {
        const pageList = previewCollection.data()?.pages;
        return direction > 0
            ? getArchiveCursor(pageList?.at(-1), "forward")
            : getArchiveCursor(pageList?.[0], "backward");
    }

    function movePreview(direction: -1 | 1): Promise<void> {
        const session = openSession;
        const parentId = archiveId();
        const isCurrent = () =>
            session === openSession && parentId === archiveId() && isOpen();
        const move = () => navigatePreview(direction, isCurrent);
        // Serialize the entire move, including any additional cursor hops.
        const request = pendingMove ? pendingMove.then(move) : move();
        pendingMove = request;
        const release = () => {
            if (pendingMove === request) pendingMove = undefined;
        };
        request.then(release, release);
        return request;
    }

    async function navigatePreview(
        direction: -1 | 1,
        isCurrent: () => boolean,
    ) {
        if (!isCurrent() || !canNavigate() || previewCollection.isFetching())
            return;
        const selectedId = previewItem()?.archive.id;
        const visitedCursorSet = new Set<string>();
        let phase: "adjacent" | "wrap" | "seek" = "adjacent";
        while (isCurrent()) {
            const fileList = previewList();
            const edge = direction > 0 ? fileList[0] : fileList.at(-1);
            if (phase !== "wrap") {
                const index = fileList.findIndex(
                    (entry) => entry.archive.id === selectedId,
                );
                const adjacent = index < 0 ? edge : fileList[index + direction];
                if (adjacent) {
                    previewItem.set(adjacent);
                    return;
                }
            }

            // An evicted neighbour still has a cursor. Wrap only at a real boundary.
            const forward = phase === "wrap" ? direction < 0 : direction > 0;
            const cursor = getBoundaryCursor(forward ? 1 : -1);
            if (cursor === null) {
                if (phase === "seek") return;
                if (phase === "adjacent") {
                    phase = "wrap";
                    continue;
                }
                if (edge) {
                    previewItem.set(edge);
                    return;
                }
                // Skip a terminal window containing no previewable files.
                phase = "seek";
                continue;
            }
            if (visitedCursorSet.has(cursor)) return;
            visitedCursorSet.add(cursor);
            const result = forward
                ? await previewCollection.fetchNextPage({
                      cancelRefetch: false,
                  })
                : await previewCollection.fetchPreviousPage({
                      cancelRefetch: false,
                  });
            if (
                !result.isSuccess ||
                result.data.pageParams.at(forward ? -1 : 0) !== cursor
            )
                return;
        }
    }

    return {
        coverUrl,
        name,
        url,
        canNavigate,
        movePreview,
        open: () => isOpen.set(true),
        close: () => {
            openSession++;
            pendingMove = undefined;
            isOpen.set(false);
        },
        markCoverError: () => coverErrorId.set(coverFileId()),
        markPreviewError: () => previewErrorId.set(previewFileId()),
    };
}
