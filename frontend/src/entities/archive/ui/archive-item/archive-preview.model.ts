import {
    computed,
    effect,
    inject,
    linkedSignal,
    type Signal,
    signal,
    untracked,
} from "@angular/core";
import { injectInfiniteQuery, injectQuery } from "@tanstack/angular-query";

import type { ArchiveScope } from "../../api/archive.api";
import { getArchiveMediaType, getArchiveRawUrl } from "../../lib/archive-media";
import { mergeArchiveList } from "../../lib/merge-archive-list";
import { type ArchiveListItem, ArchiveTypeSchema } from "../../model/archive.schema";
import { ArchiveQuery } from "../../query/archive.query";
import { getArchiveCursor } from "../../query/archive-prefetch.query";
import { ArchivePreviewQuery } from "../../query/archive-preview.query";

export type ArchiveDisplayItem = Pick<ArchiveListItem, "currentFileId" | "currentFileFormat"> & {
    archive: Pick<ArchiveListItem["archive"], "id" | "name" | "type" | "createdAt" | "updatedAt">;
};

export function injectArchivePreviewModel(
    item: Signal<ArchiveDisplayItem>,
    scope: Signal<ArchiveScope | undefined>,
    resumeFileId?: Signal<string | undefined>,
) {
    const archiveQuery = inject(ArchiveQuery);
    const previewQuery = inject(ArchivePreviewQuery);

    const archiveId = computed(() => item().archive.id);
    const isFileContainer = computed(
        () => item().archive.type === ArchiveTypeSchema.enum.FILE_CONTAINER,
    );
    const isOpen = signal(false);
    const previewContext = computed(() => ({
        archiveId: archiveId(),
        resumeFileId: !isFileContainer() ? resumeFileId?.() : undefined,
        // Only an open file preview observes its sibling window.
        siblingScope: isFileContainer() && isOpen() ? scope() : undefined,
    }));
    let openSession = 0;

    const coverQuery = injectQuery(() => ({
        ...archiveQuery.cover(archiveId()),
        enabled: !resumeFileId && !isFileContainer(),
    }));
    const previewCollection = injectInfiniteQuery(() => ({
        ...previewQuery.collection(
            previewContext().siblingScope ?? {
                type: "PARENT",
                parentId: archiveId(),
            },
        ),
        enabled: isOpen() && (!isFileContainer() || !!previewContext().siblingScope),
    }));

    const coverIdList = computed(() => {
        if (isFileContainer()) {
            if (getArchiveMediaType(item().currentFileFormat) !== "image") return [];
            const id = item().currentFileId;
            return id ? [id] : [];
        }
        return coverQuery.data()?.coverList.map((image) => image.fileId) ?? [];
    });
    const failedIdSet = linkedSignal({
        source: coverIdList,
        computation: () => new Set<string>(),
    });
    const availableIdList = computed(() => coverIdList().filter((id) => !failedIdSet().has(id)));
    const coverIndex = linkedSignal({
        source: availableIdList,
        computation: () => 0,
    });
    const coverFileId = computed(() => availableIdList()[coverIndex()] ?? null);
    const coverUrl = computed(() => getArchiveRawUrl(coverFileId()));

    const structuralList = computed(() => mergeArchiveList(previewCollection.data()?.pages));
    const locating = linkedSignal(
        () => !!previewContext().siblingScope || !!previewContext().resumeFileId,
    );
    // A shared structural window can already have evicted the target. Walk to
    // its beginning first, then search forward, never borrowing a view cursor.
    const seekState = computed(() => ({
        context: previewContext(),
        backward: true,
        visited: new Set<string>(),
    }));

    effect(() => {
        if (previewCollection.isError() && previewContext().resumeFileId) {
            locating.set(false);
            return;
        }
        if (!locating() || previewCollection.isFetching() || !previewCollection.isSuccess()) return;
        const state = seekState();
        if (
            structuralList().some((entry) =>
                state.context.resumeFileId
                    ? entry.currentFileId === state.context.resumeFileId
                    : entry.archive.id === state.context.archiveId,
            )
        ) {
            locating.set(false);
            return;
        }
        if (!previewCollection.hasPreviousPage()) state.backward = false;
        const cursor = getBoundaryCursor(state.backward ? -1 : 1);
        if (cursor === null || state.visited.has(cursor)) {
            if (state.context.resumeFileId) locating.set(false);
            return;
        }
        state.visited.add(cursor);
        untracked(() =>
            state.backward
                ? previewCollection.fetchPreviousPage({ cancelRefetch: false })
                : previewCollection.fetchNextPage({ cancelRefetch: false }),
        );
    });

    const previewList = computed(() => {
        if (locating() && previewContext().resumeFileId) return [];
        const itemList =
            isFileContainer() && (!previewContext().siblingScope || locating())
                ? [item()]
                : structuralList();
        return itemList.filter((entry) => entry.currentFileId != null);
    });
    type PreviewItem = ReturnType<typeof previewList>[number];
    let pendingMove:
        | {
              context: ReturnType<typeof previewContext>;
              request: Promise<void>;
          }
        | undefined;
    const previewItem = linkedSignal({
        source: () => ({ fileList: previewList(), context: previewContext() }),
        computation: ({ fileList, context }, previous): PreviewItem | undefined => {
            const selected = previous?.source.context === context ? previous.value : undefined;
            const selectedId =
                selected?.archive.id ?? (context.siblingScope ? context.archiveId : undefined);
            // Keep the displayed file stable while a wrap crosses the entire window.
            return (
                fileList.find((entry) => entry.archive.id === selectedId) ??
                (pendingMove?.context === context ? selected : undefined) ??
                (context.resumeFileId
                    ? fileList.find((entry) => entry.currentFileId === context.resumeFileId)
                    : undefined) ??
                fileList[0]
            );
        },
    });
    const name = computed(() => previewItem()?.archive.name ?? null);
    const previewFileId = computed(() => previewItem()?.currentFileId ?? null);
    const previewErrorId = signal<string | null>(null);
    const url = computed(() => getArchiveRawUrl(previewFileId(), previewErrorId()));

    const canNavigate = computed(
        () =>
            isOpen() &&
            (!isFileContainer() || (!!previewContext().siblingScope && !locating())) &&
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
        const context = previewContext();
        const isCurrent = () => session === openSession && context === previewContext() && isOpen();
        const move = () => navigatePreview(direction, isCurrent);
        // Serialize the entire move, including any additional cursor hops.
        const request = pendingMove?.context === context ? pendingMove.request.then(move) : move();
        pendingMove = { context, request };
        const release = () => {
            if (pendingMove?.request === request) pendingMove = undefined;
        };
        request.then(release, release);
        return request;
    }

    async function navigatePreview(direction: -1 | 1, isCurrent: () => boolean) {
        if (!isCurrent() || !canNavigate() || previewCollection.isFetching()) return;
        const selectedId = previewItem()?.archive.id;
        const visitedCursorSet = new Set<string>();
        let phase: "adjacent" | "wrap" | "seek" = "adjacent";
        while (isCurrent()) {
            const fileList = previewList();
            const edge = direction > 0 ? fileList[0] : fileList.at(-1);
            if (phase !== "wrap") {
                const index = fileList.findIndex((entry) => entry.archive.id === selectedId);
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
            if (!result.isSuccess || result.data.pageParams.at(forward ? -1 : 0) !== cursor) return;
        }
    }

    return {
        coverUrl,
        locating,
        archiveId: computed(() =>
            isFileContainer() ? (previewItem()?.archive.id ?? archiveId()) : archiveId(),
        ),
        lastFile: computed(
            () =>
                isFileContainer() ||
                (!!previewItem() &&
                    previewItem() === previewList().at(-1) &&
                    !previewCollection.hasNextPage()),
        ),
        name,
        url,
        fileId: previewFileId,
        format: computed(() => previewItem()?.currentFileFormat),
        canNavigate,
        movePreview,
        open: () => isOpen.set(true),
        close: () => {
            openSession++;
            pendingMove = undefined;
            isOpen.set(false);
        },
        coverIndex,
        coverCount: computed(() => availableIdList().length),
        nextCover: () =>
            coverIndex.update((index) => (index + 1) % Math.max(1, availableIdList().length)),
        markCoverError: () => {
            const id = coverFileId();
            if (id) failedIdSet.update((set) => new Set(set).add(id));
        },
        markPreviewError: () => previewErrorId.set(previewFileId()),
    };
}
