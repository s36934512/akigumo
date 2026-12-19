import { vi } from "vitest";

import {
    ArchivePrefetch,
    archivePrefetchConfig,
} from "./archive-prefetch.query";

function createPage(
    nextCursor: string | null,
    previousCursor: string | null = null,
) {
    return {
        archiveList: [],
        pagination: {
            total: 3,
            pageSize: 1,
            nextCursor,
            previousCursor,
            hasNextPage: nextCursor !== null,
            hasPreviousPage: previousCursor !== null,
        },
    };
}

afterEach(() => vi.restoreAllMocks());

it("stops speculative requests at the cursor lifetime while still allowing explicit navigation", async () => {
    const now = vi.spyOn(Date, "now").mockReturnValue(100);
    const request = vi
        .fn()
        .mockResolvedValueOnce(createPage(null, "old"))
        .mockResolvedValueOnce(createPage(null, "new"));
    const prefetch = new ArchivePrefetch(request, { forward: 1, backward: 1 });
    // 讓單頁快取仍有效，單獨驗證整條游標鏈的期限。
    now.mockReturnValue(100 + archivePrefetchConfig.cursorLifetimeMs - 1);
    prefetch.prefetch([createPage("next")]);
    expect(request).toHaveBeenCalledExactlyOnceWith("next");

    now.mockReturnValue(100 + archivePrefetchConfig.cursorLifetimeMs);
    prefetch.prefetch([createPage("unused", "previous")]);
    const page = await prefetch.loadPage("next", "forward");

    expect(page.pagination.previousCursor).toBe("new");
    expect(request.mock.calls).toEqual([["next"], ["next"]]);
});

it("deduplicates a looping cursor within each direction while keeping opposite pages independent", async () => {
    const next = createPage("same", "before");
    const previous = createPage("after", "same");
    const request = vi
        .fn()
        .mockResolvedValueOnce(next)
        .mockResolvedValueOnce(previous);
    const prefetch = new ArchivePrefetch(request, { forward: 3, backward: 3 });
    prefetch.prefetch([createPage("same", "same")]);

    const pageList = await Promise.all([
        prefetch.loadPage("same", "forward"),
        prefetch.loadPage("same", "backward"),
        prefetch.loadPage("same", "forward"),
    ]);
    expect(pageList).toEqual([next, previous, next]);
    expect(request.mock.calls).toEqual([["same"], ["same"]]);
});
