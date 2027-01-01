import type { CursorDirection } from "./cursor.schema.js";

type CreateCursorPageInput<T> = {
    itemList: readonly T[];
    pageSize: number;
    direction: CursorDirection;
    hasCursor: boolean;
};

export type CursorPage<T> = {
    itemList: T[];
    hasNextPage: boolean;
    hasPreviousPage: boolean;
};

export function createCursorPage<T>({
    itemList,
    pageSize,
    direction,
    hasCursor,
}: CreateCursorPageInput<T>): CursorPage<T> {
    const hasMore = itemList.length > pageSize;

    const pageItemList = itemList.slice(0, pageSize);

    const hasBoundary = hasCursor && pageItemList.length > 0;

    const reversePage = direction === "PREVIOUS";

    if (reversePage) {
        pageItemList.reverse();
    }

    return {
        itemList: pageItemList,

        hasNextPage: reversePage ? hasBoundary : hasMore,

        hasPreviousPage: reversePage ? hasMore : hasBoundary,
    };
}
