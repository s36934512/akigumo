import { HttpErrorResponse } from "@angular/common/http";
import { TestBed } from "@angular/core/testing";
import { InfiniteQueryObserver, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DefaultService } from "#app/shared/api";
import type { PostApiV1ArchiveQueryBody } from "#app/shared/api/model";
import { SseBrokerService } from "#app/shared/services/sse-broker.service";
import { ArchiveSync } from "../sync/archive.sync";
import { archiveQueryKey } from "./archive.key";
import { ArchiveCollectionQuery } from "./archive-collection.query";

function createPage(
    nextCursor: string | null,
    previousCursor: string | null,
    total = 2,
) {
    return {
        type: "LIST_ARCHIVE",
        data: {
            archiveList: [],
            pagination: {
                total,
                pageSize: 1,
                nextCursor,
                previousCursor,
                hasNextPage: nextCursor !== null,
                hasPreviousPage: previousCursor !== null,
            },
        },
    };
}

function createObserver(maxPages = 1, prefetchPageCount = 0) {
    const client = new QueryClient();
    const request =
        vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>();
    TestBed.configureTestingModule({
        providers: [
            { provide: QueryClient, useValue: client },
            {
                provide: SseBrokerService,
                useValue: { listen: vi.fn(), registerHandler: () => vi.fn() },
            },
            {
                provide: DefaultService,
                useValue: { postApiV1ArchiveQuery: request },
            },
        ],
    });
    TestBed.inject(ArchiveSync);
    const query = TestBed.inject(ArchiveCollectionQuery);
    const observer = new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    );
    return { client, request, observer, query };
}

describe("LIST_ARCHIVE", () => {
    it("resets evicted cursors and both prefetch directions only for the reordered parent", async () => {
        const { request, observer, client, query } = createObserver(1, 1);
        const otherKey = query.infiniteCollection(
            { scope: { type: "PARENT", parentId: "other" } },
            1,
        ).queryKey;
        client.setQueryData(otherKey, { pages: [createPage(null, null).data], pageParams: [null] });
        const previous = client.getQueryData(otherKey);
        const calls = () => request.mock.calls.map(([body]) => body.query.cursor);
        request
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
            .mockResolvedValueOnce(createPage(null, "old-next"))
            .mockResolvedValueOnce(createPage("old-prev", null))
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
            .mockResolvedValueOnce(createPage(null, "new-next"))
            .mockResolvedValueOnce(createPage("new-prev", null));
        const stop = observer.subscribe(() => {});
        try {
            await observer.refetch();
            await observer.fetchNextPage();
            expect(observer.getCurrentResult().data?.pageParams).toEqual(["second"]);
            await query.resetOrder({ type: "ROOT" });
            expect(observer.getCurrentResult().data?.pageParams).toEqual([null]);
            await observer.fetchNextPage();
            expect(calls()).toEqual([null, "second", "third", "back", null, "second", "third", "back"]);
            expect(client.getQueryData(otherKey)).toBe(previous);
        } finally {
            stop();
            client.clear();
        }
    });

    it("uses server boundaries and preserves opaque cursors in both directions", async () => {
        const { request, observer } = createObserver();
        request
            .mockResolvedValueOnce(createPage("next/+", null))
            .mockResolvedValueOnce(createPage(null, "prev="))
            .mockResolvedValueOnce(createPage("next/+", null));
        await observer.refetch();
        expect(observer.getCurrentResult().hasPreviousPage).toBe(false);
        const last = await observer.fetchNextPage();
        expect(last.hasNextPage).toBe(false);
        expect(last.hasPreviousPage).toBe(true);
        expect(last.data?.pages).toHaveLength(1);
        expect(last.data?.pages[0].pagination.total).toBe(2);
        await observer.fetchPreviousPage();
        expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "next/+",
            "prev=",
        ]);
    });

    it("restores the evicted first page from the leading cursor", async () => {
        const { request, observer } = createObserver(5);
        for (let index = 0; index < 6; index++) {
            request.mockResolvedValueOnce(
                createPage(
                    index === 5 ? null : `next${index}`,
                    index === 0 ? null : `back${index}`,
                    6,
                ),
            );
        }
        request.mockResolvedValueOnce(createPage("new", null, 6));
        await observer.refetch();
        for (let index = 0; index < 5; index++) await observer.fetchNextPage();
        expect(observer.getCurrentResult().hasPreviousPage).toBe(true);
        const result = await observer.fetchPreviousPage();
        expect(request.mock.calls.at(-1)?.[0].query.cursor).toBe("back1");
        expect(result.data?.pages).toHaveLength(5);
        expect(result.hasPreviousPage).toBe(false);
        expect(result.hasNextPage).toBe(true);
    });

    it("rebuilds a stale window after a revision change during invalidation", async () => {
        const { request, client, observer } = createObserver();
        request
            .mockResolvedValueOnce(createPage("next", null))
            .mockResolvedValueOnce(createPage(null, "back"))
            .mockRejectedValueOnce(
                new HttpErrorResponse({ status: 409, error: "CURSOR_STALE" }),
            )
            .mockResolvedValueOnce(createPage(null, null, 0));
        const unsubscribe = observer.subscribe(() => {});
        await observer.refetch();
        await observer.fetchNextPage();
        await client.invalidateQueries({ queryKey: archiveQueryKey });
        await vi.waitFor(() =>
            expect(
                observer.getCurrentResult().data?.pages[0].pagination.total,
            ).toBe(0),
        );
        expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "next",
            "next",
            null,
        ]);
        unsubscribe();
    });

    it.each([
        [409, "CURSOR_STALE"],
        [400, "INVALID_CURSOR"],
    ] as const)("resets a failed cursor once (%i)", async (status, error) => {
        const { request, observer } = createObserver();
        request
            .mockResolvedValueOnce(createPage("next", null))
            .mockRejectedValueOnce(new HttpErrorResponse({ status, error }))
            .mockRejectedValueOnce(new HttpErrorResponse({ status, error }));
        const unsubscribe = observer.subscribe(() => {});
        await observer.refetch();
        await observer.fetchNextPage();
        await vi.waitFor(() =>
            expect(observer.getCurrentResult().isError).toBe(true),
        );
        expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "next",
            null,
        ]);
        unsubscribe();
    });

    it("isolates changed filters and refreshes active results on archive invalidation", async () => {
        const { request, client, observer, query } = createObserver();
        request.mockResolvedValue(createPage(null, null, 0));
        const unsubscribe = observer.subscribe(() => {});
        await observer.refetch();
        await client.invalidateQueries({ queryKey: archiveQueryKey });
        expect(request).toHaveBeenCalledTimes(2);
        const filter = {
            scope: {
                type: "PARENT",
                parentId: "11111111-1111-4111-8111-111111111111",
            },
            search: "abc",
            archiveType: ["WORK"],
            sort: [{ field: "name", direction: "desc" }],
        } satisfies Omit<PostApiV1ArchiveQueryBody["query"], "type">;
        observer.setOptions(query.infiniteCollection(filter, 1));
        await observer.refetch();
        const result = observer.getCurrentResult();
        expect(request).toHaveBeenLastCalledWith({
            query: { ...filter, type: "LIST_ARCHIVE", cursor: null },
        });
        expect(result.hasPreviousPage || result.hasNextPage).toBe(false);
        expect(result.data?.pages[0].pagination.total).toBe(0);
        unsubscribe();
    });
});

describe("archive cursor prefetch", () => {
    it("isolates a late preload when only sort priority changes, even with identical cursors", async () => {
        const { client, request, observer, query } = createObserver(5, 2);
        const filter = {
            scope: { type: "ROOT" },
            sort: [
                { field: "name", direction: "asc" },
                { field: "updatedAt", direction: "desc" },
            ],
        } satisfies Omit<PostApiV1ArchiveQueryBody["query"], "type">;
        const reversed = { ...filter, sort: [...filter.sort].reverse() };
        const original = query.infiniteCollection(filter, 5, 2);
        const replacement = query.infiniteCollection(reversed, 5, 2);
        expect(original.queryKey).not.toEqual(replacement.queryKey);
        expect(query.collection(filter).queryKey).not.toEqual(
            query.collection(reversed).queryKey,
        );
        let resolveOld!: (value: unknown) => void;
        request
            .mockResolvedValueOnce(createPage("shared", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    resolveOld = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("shared", null))
            .mockResolvedValueOnce(createPage(null, "fresh"));

        observer.setOptions(original);
        const stop = observer.subscribe(() => {});
        try {
            await observer.refetch();
            const pending = observer.fetchNextPage({ cancelRefetch: false });
            observer.setOptions(replacement);
            await observer.refetch();
            resolveOld(createPage("obsolete", "wrong"));
            await pending;
            const result = await observer.fetchNextPage();
            expect(result.data?.pages.at(-1)?.pagination.previousCursor).toBe(
                "fresh",
            );
            expect(
                request.mock.calls.map(([{ query }]) => [
                    query.sort,
                    query.cursor,
                ]),
            ).toEqual([
                [filter.sort, null],
                [filter.sort, "shared"],
                [reversed.sort, null],
                [reversed.sort, "shared"],
            ]);
        } finally {
            stop();
            client.clear();
        }
    });

    it("walks two pages per edge without moving the window and reuses both directions after eviction", async () => {
        const { request, observer } = createObserver(2, 2);
        const pageMap = new Map([
            [null, createPage("B", null, 6)],
            ["B", createPage("C", "backA", 6)],
            ["C", createPage("D", "backB", 6)],
            ["D", createPage("E", "backC", 6)],
            ["E", createPage("F", "backD", 6)],
            ["F", createPage(null, "backE", 6)],
            ["backB", createPage("C", "backAgain", 6)],
            ["backAgain", createPage("B", null, 6)],
            ["backA", createPage("B", null, 6)],
        ]);
        request.mockImplementation(async ({ query }) =>
            pageMap.get(query.cursor ?? null),
        );
        const unsubscribe = observer.subscribe(() => {});
        const getCursorList = () =>
            request.mock.calls.map(([body]) => body.query.cursor);
        await observer.refetch();
        await vi.waitFor(() =>
            expect(getCursorList()).toEqual([null, "B", "C"]),
        );
        expect(observer.getCurrentResult().data?.pageParams).toEqual([null]);
        expect(observer.getCurrentResult().hasPreviousPage).toBe(false);
        await observer.fetchNextPage();
        await observer.fetchNextPage();
        await observer.fetchNextPage();
        await vi.waitFor(() => expect(getCursorList()).toContain("backAgain"));
        expect(getCursorList()).toContain("F");
        expect(observer.getCurrentResult().data?.pageParams).toEqual([
            "C",
            "D",
        ]);
        expect(observer.getCurrentResult().data?.pages).toEqual([
            pageMap.get("C")?.data,
            pageMap.get("D")?.data,
        ]);
        const before = getCursorList().length;
        const result = await observer.fetchPreviousPage();
        expect(result.data?.pageParams).toEqual(["backB", "C"]);
        expect(getCursorList().slice(before)).not.toContain("backB");
        const first = await observer.fetchPreviousPage();
        expect(first.data?.pageParams).toEqual(["backAgain", "backB"]);
        expect(getCursorList().slice(before)).not.toContain("backAgain");
        expect(first.hasPreviousPage).toBe(false);
        unsubscribe();
    });

    it("shares a pending request and stops at the last page", async () => {
        const { request, observer } = createObserver(5, 2);
        let resolvePage: (value: unknown) => void = () => {};
        request
            .mockResolvedValueOnce(createPage("B", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    resolvePage = resolve;
                }),
            );
        const unsubscribe = observer.subscribe(() => {});
        await observer.refetch();
        expect(request).toHaveBeenCalledTimes(2);
        const pending = observer.fetchNextPage({ cancelRefetch: false });
        expect(observer.getCurrentResult().data?.pages).toHaveLength(1);
        resolvePage(createPage(null, "backA"));
        const last = await pending;
        expect(last.hasNextPage).toBe(false);
        expect(last.data?.pageParams).toEqual([null, "B"]);
        expect(request).toHaveBeenCalledTimes(2);
        unsubscribe();
    });

    it("discards delayed results across parent, sort, filter and revision changes", async () => {
        const { client, request, observer, query } = createObserver(5, 2);
        let finishOld: (value: unknown) => void = () => {};
        request
            .mockResolvedValueOnce(createPage("shared", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishOld = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("shared", null))
            .mockResolvedValueOnce(createPage(null, "fresh"))
            .mockResolvedValueOnce(createPage("shared", null))
            .mockResolvedValueOnce(createPage(null, "newRevision"));
        const unsubscribe = observer.subscribe(() => {});
        await observer.refetch();
        observer.setOptions(
            query.infiniteCollection(
                {
                    scope: {
                        type: "PARENT",
                        parentId: "11111111-1111-4111-8111-111111111111",
                    },
                    sort: [{ field: "name", direction: "desc" }],
                    search: "filter",
                    archiveType: ["WORK"],
                    include: { currentFile: true },
                    showDeleted: true,
                    pageSize: 2,
                },
                5,
                2,
            ),
        );
        await observer.refetch();
        await client.invalidateQueries({ queryKey: archiveQueryKey });
        finishOld(createPage("obsolete", null));
        const result = await observer.fetchNextPage();
        expect(result.data?.pages.at(-1)?.pagination.previousCursor).toBe(
            "newRevision",
        );
        expect(request).toHaveBeenCalledTimes(6);
        unsubscribe();
    });

    it("keeps speculative errors out of the window and recovers a stale cursor on demand", async () => {
        const { request, observer } = createObserver(5, 2);
        request
            .mockResolvedValueOnce(createPage("old", null))
            .mockRejectedValueOnce(
                new HttpErrorResponse({ status: 409, error: "CURSOR_STALE" }),
            )
            .mockResolvedValueOnce(createPage(null, null, 0));
        const unsubscribe = observer.subscribe(() => {});
        await observer.refetch();
        expect(observer.getCurrentResult().isSuccess).toBe(true);
        expect(
            observer.getCurrentResult().data?.pages[0].pagination.total,
        ).toBe(2);
        await observer.fetchNextPage();
        await vi.waitFor(() =>
            expect(
                observer.getCurrentResult().data?.pages[0].pagination.total,
            ).toBe(0),
        );
        expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "old",
            null,
        ]);
        unsubscribe();
    });

    it("retries an expired speculative entry through the API", async () => {
        const { request, observer } = createObserver(5, 2);
        request
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "old"))
            .mockResolvedValueOnce(createPage(null, "fresh"));
        const unsubscribe = observer.subscribe(() => {});
        await observer.refetch();
        const clock = vi
            .spyOn(Date, "now")
            .mockReturnValue(Date.now() + 90_000);
        try {
            const result = await observer.fetchNextPage();
            expect(result.data?.pages.at(-1)?.pagination.previousCursor).toBe(
                "fresh",
            );
            expect(request).toHaveBeenCalledTimes(3);
        } finally {
            clock.mockRestore();
            unsubscribe();
        }
    });

    it("limits a configured one-page chain and retries a failed preload on demand", async () => {
        const { request, observer } = createObserver(5, 1);
        request
            .mockResolvedValueOnce(createPage("B", null))
            .mockRejectedValueOnce(new Error("offline"))
            .mockResolvedValueOnce(createPage("C", "backA"))
            .mockResolvedValueOnce(createPage("D", "backB"));
        const unsubscribe = observer.subscribe(() => {});
        await observer.refetch();
        await vi.waitFor(() => expect(request).toHaveBeenCalledTimes(2));
        expect(observer.getCurrentResult().isSuccess).toBe(true);
        const result = await observer.fetchNextPage();
        expect(result.data?.pageParams).toEqual([null, "B"]);
        expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "B",
            "B",
            "C",
        ]);
        unsubscribe();
    });

    it("isolates an in-flight foreground cache hit when the revision is invalidated", async () => {
        const { request, observer, client } = createObserver(5, 2);
        let resolvePage: (value: unknown) => void = () => {};
        request
            .mockResolvedValueOnce(createPage("old", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    resolvePage = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage(null, null, 0));
        const unsubscribe = observer.subscribe(() => {});
        await observer.refetch();
        const pending = observer.fetchNextPage({ cancelRefetch: false });
        await client.invalidateQueries({ queryKey: archiveQueryKey });
        resolvePage(createPage("stale", "previous"));
        await pending;
        expect(observer.getCurrentResult().data?.pageParams).toEqual([null]);
        expect(
            observer.getCurrentResult().data?.pages[0].pagination.total,
        ).toBe(0);
        expect(request).toHaveBeenCalledTimes(3);
        unsubscribe();
    });
});

describe("archive collection cache lifetime", () => {
    it("shares identical filters but isolates finite lists, window sizes and parent scopes", () => {
        const { client, query } = createObserver();
        const filter = { scope: { type: "ROOT" }, pageSize: 30 } as const;
        const original = query.infiniteCollection(filter, 5, 2);
        const same = query.infiniteCollection(
            { pageSize: 30, scope: { type: "ROOT" } },
            5,
            0,
        );
        const other = query.infiniteCollection(
            {
                ...filter,
                scope: { type: "PARENT", parentId: "parent" },
            },
            5,
            2,
        );

        client.setQueryData(original.queryKey, {
            pages: [createPage(null, null).data],
            pageParams: [null],
        });

        expect(client.getQueryData(same.queryKey)?.pages).toHaveLength(1);
        for (const key of [
            query.collection(filter).queryKey,
            query.infiniteCollection(filter, 1).queryKey,
            query.infiniteCollection({ ...filter, search: "book" }, 5).queryKey,
            other.queryKey,
        ])
            expect(client.getQueryData(key)).toBeUndefined();
        client.clear();
    });

    it("stops both preload chains on removal and cannot repopulate a new query with old results", async () => {
        const { request, observer, client, query } = createObserver(5, 2);
        let finishForward!: (value: unknown) => void;
        let finishBackward!: (value: unknown) => void;
        request
            .mockResolvedValueOnce(createPage("B", "A"))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishForward = resolve;
                }),
            )
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishBackward = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "fresh"));

        const unsubscribe = observer.subscribe(() => {});
        await observer.refetch();
        expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "B",
            "A",
        ]);
        client.removeQueries({ queryKey: archiveQueryKey });
        expect(
            client.getQueryCache().findAll({ queryKey: archiveQueryKey }),
        ).toHaveLength(0);
        unsubscribe();

        // 移除後重建相同的 key 和游標。先前兩個方向的回應都不能再延伸預載鏈。
        const replacement = new InfiniteQueryObserver(
            client,
            query.infiniteCollection(
                {
                    scope: { type: "ROOT" },
                    pageSize: 1,
                },
                5,
                2,
            ),
        );
        const stop = replacement.subscribe(() => {});
        try {
            await replacement.refetch();
            finishForward(createPage("obsolete-next", null));
            finishBackward(createPage(null, "obsolete-previous"));
            const result = await replacement.fetchNextPage();
            expect(result.data?.pages.at(-1)?.pagination.previousCursor).toBe(
                "fresh",
            );
            expect(
                request.mock.calls.map(([body]) => body.query.cursor),
            ).toEqual([null, "B", "A", null, "B"]);
        } finally {
            stop();
            client.clear();
        }
    });

    it("keeps a shared preload alive until the last observer leaves", async () => {
        const { request, observer, client, query } = createObserver(5, 2);
        const other = new InfiniteQueryObserver(
            client,
            query.infiniteCollection(
                {
                    scope: { type: "ROOT" },
                    pageSize: 1,
                },
                5,
                2,
            ),
        );
        let complete!: (value: unknown) => void;
        request
            .mockResolvedValueOnce(createPage("B", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    complete = resolve;
                }),
            );
        const stopFirst = observer.subscribe(() => {});
        const stopSecond = other.subscribe(() => {});
        await observer.refetch();
        stopFirst();

        const pending = other.fetchNextPage({ cancelRefetch: false });
        complete(createPage(null, "A"));
        expect((await pending).data?.pageParams).toEqual([null, "B"]);
        expect(request).toHaveBeenCalledTimes(2);
        stopSecond();

        await vi.waitFor(() =>
            expect(
                client.getQueryCache().findAll({ queryKey: archiveQueryKey }),
            ).toHaveLength(0),
        );
    });

    it("discards speculative data after a manual cache replacement even if cursors match", async () => {
        const { request, observer, client } = createObserver(5, 1);
        request
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "old"))
            .mockResolvedValueOnce(createPage(null, "fresh"));
        const stop = observer.subscribe(() => {});
        try {
            await observer.refetch();
            client.setQueryData(observer.options.queryKey, {
                pages: [createPage("B", null, 7).data],
                pageParams: [null],
            });

            const result = await observer.fetchNextPage();
            expect(result.data?.pages[0].pagination.total).toBe(7);
            expect(result.data?.pages[1].pagination.previousCursor).toBe(
                "fresh",
            );
            expect(request).toHaveBeenCalledTimes(3);
        } finally {
            stop();
        }
    });

    it("keeps the current page on a failed PREVIOUS request and retries the same cursor", async () => {
        const { request, observer } = createObserver(1);
        request
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "A"))
            .mockRejectedValueOnce(new Error("offline"))
            .mockResolvedValueOnce(createPage("B", null));
        await observer.refetch();
        await observer.fetchNextPage();

        const failure = await observer.fetchPreviousPage();
        expect(failure.isFetchPreviousPageError).toBe(true);
        expect(failure.data?.pageParams).toEqual(["B"]);

        const retry = await observer.fetchPreviousPage();
        expect(retry.isSuccess).toBe(true);
        expect(retry.data?.pageParams).toEqual(["A"]);
        expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "B",
            "A",
            "A",
        ]);
    });
});
