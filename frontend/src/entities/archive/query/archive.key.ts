import type {
    PostApiV1ArchiveOrderListBody,
    PostApiV1ArchiveTrashQueryBody,
} from "#app/shared/api/model";

import type { ArchiveCollectionFilter } from "../api/archive.api";

export type ArchiveTrashFilter = Omit<
    Extract<PostApiV1ArchiveTrashQueryBody, { type: "TRASH" }>,
    "page"
>;
export type ArchiveTrashChildrenFilter = Omit<
    Extract<PostApiV1ArchiveTrashQueryBody, { type: "TRASH_CHILDREN" }>,
    "page"
>;

export const archiveQueryKey = ["archive"] as const;

export const archiveReferenceQueryKey = (conceptId: string) =>
    [...archiveQueryKey, "reference", conceptId] as const;

export const archiveCoverQueryKey = (
    archiveId: string,
    includeCandidates: boolean,
) => [...archiveQueryKey, "cover", archiveId, includeCandidates] as const;

export const archiveDetailQueryKey = (archiveId: string, showDeleted = false) =>
    [...archiveQueryKey, "detail", archiveId, showDeleted] as const;

export const archiveParentsQueryKey = (archiveId: string) =>
    [...archiveQueryKey, "parents", archiveId] as const;

export const archiveTrashQueryKey = (query: PostApiV1ArchiveTrashQueryBody) =>
    [...archiveQueryKey, "trash", query] as const;

export const archiveInfiniteTrashQueryKey = (query: ArchiveTrashFilter) =>
    [...archiveQueryKey, "infinite-trash", query] as const;

export const archiveInfiniteTrashChildrenQueryKey = (
    query: ArchiveTrashChildrenFilter,
) => [...archiveQueryKey, "infinite-trash-children", query] as const;

export const archiveOrderListQueryKey = (
    query: PostApiV1ArchiveOrderListBody,
) => [...archiveQueryKey, "order-list", query] as const;

export const archiveCollectionQueryKey = (filter: ArchiveCollectionFilter) =>
    [...archiveQueryKey, "collection", filter] as const;

export const archiveInfiniteCollectionPrefix = (filter: ArchiveCollectionFilter) =>
    [...archiveQueryKey, "infinite-collection", filter] as const;

export const archiveInfiniteCollectionQueryKey = (
    filter: ArchiveCollectionFilter,
    maxPages: number,
) => [...archiveInfiniteCollectionPrefix(filter), maxPages] as const;
