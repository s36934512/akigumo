import { TestBed } from "@angular/core/testing";
import { InfiniteQueryObserver, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DefaultService } from "#app/shared/api";
import { ConceptQuery } from "./concept.query";

it("accepts the current root body and follows neighbor cursors without mixing caches", async () => {
    const category = {
        nodeList: [],
        pagination: {
            page: 1,
            pageSize: 30,
            total: 0,
            totalPage: 0,
            hasNextPage: false,
        },
    };
    const request = vi
        .fn()
        .mockResolvedValueOnce({ isolated: category, keyOnly: category })
        .mockResolvedValueOnce({
            operation: "NEIGHBORS",
            data: {
                nodeList: [],
                statementList: [],
                pagination: { hasNextPage: true, nextCursor: "42-1" },
            },
        })
        .mockResolvedValueOnce({
            nodeList: [],
            statementList: [],
            pagination: { hasNextPage: false, nextCursor: null },
        });
    TestBed.configureTestingModule({
        providers: [
            {
                provide: DefaultService,
                useValue: { postApiV1OntologyResolver: request },
            },
        ],
    });
    const query = TestBed.inject(ConceptQuery);
    const client = new QueryClient();
    const root = await client.fetchInfiniteQuery(query.root());
    expect(root.pages[0].isolated).toEqual(category);
    const observer = new InfiniteQueryObserver(client, query.neighbors("a"));
    await observer.refetch();
    const result = await observer.fetchNextPage();
    expect(result.hasNextPage).toBe(false);
    expect(request).toHaveBeenLastCalledWith({
        operation: "NEIGHBORS",
        conceptId: "a",
        cursor: "42-1",
    });
    expect(result.data?.pages).toHaveLength(2);
    client.clear();
});

it.each(["isolated", "keyOnly"])(
    "continues ROOT while only %s has another page",
    async (branch) => {
        const category = (page: number, more: boolean) => ({
            nodeList: [],
            pagination: {
                page,
                pageSize: 30,
                total: more ? 31 : 0,
                totalPage: more ? 2 : 0,
                hasNextPage: more,
            },
        });
        const request = vi
            .fn()
            .mockResolvedValueOnce({
                isolated: category(1, branch === "isolated"),
                keyOnly: category(1, branch === "keyOnly"),
            })
            .mockResolvedValueOnce({
                operation: "ROOT",
                data: {
                    isolated: category(2, false),
                    keyOnly: category(2, false),
                },
            });
        TestBed.configureTestingModule({
            providers: [
                {
                    provide: DefaultService,
                    useValue: { postApiV1OntologyResolver: request },
                },
            ],
        });
        const client = new QueryClient();
        const observer = new InfiniteQueryObserver(
            client,
            TestBed.inject(ConceptQuery).root(),
        );
        try {
            await observer.refetch();
            expect(observer.getCurrentResult().hasNextPage).toBe(true);
            const last = await observer.fetchNextPage();
            expect(last.hasNextPage).toBe(false);
            expect(last.data?.pageParams).toEqual([1, 2]);
            expect(request).toHaveBeenLastCalledWith({
                operation: "ROOT",
                isolated: { page: 2 },
                keyOnly: { page: 2 },
            });
        } finally {
            client.clear();
        }
    },
);

it("rejects a valid NEIGHBORS envelope returned for ROOT without caching it", async () => {
    const request = vi.fn().mockResolvedValue({
        operation: "NEIGHBORS",
        data: {
            nodeList: [],
            statementList: [],
            pagination: { hasNextPage: false, nextCursor: null },
        },
    });
    TestBed.configureTestingModule({
        providers: [
            {
                provide: DefaultService,
                useValue: { postApiV1OntologyResolver: request },
            },
        ],
    });
    const client = new QueryClient();
    const root = TestBed.inject(ConceptQuery).root();
    await expect(client.fetchInfiniteQuery(root)).rejects.toThrow(
        "ROOT 回應類型不符",
    );
    expect(client.getQueryData(root.queryKey)).toBeUndefined();
    client.clear();
});

it("retains the search filter on page two without overwriting a finite list or another term", async () => {
    const request = vi.fn(async ({ page }: { page: number }) => ({
        conceptList: [],
        pagination: {
            page,
            pageSize: 30,
            total: 31,
            totalPage: 2,
            hasNextPage: page === 1,
        },
    }));
    TestBed.configureTestingModule({
        providers: [
            {
                provide: DefaultService,
                useValue: { postApiV1OntologyQuery: request },
            },
        ],
    });
    const query = TestBed.inject(ConceptQuery);
    const client = new QueryClient();
    const filter = { search: "alpha", showDeleted: false };
    const finite = query.list(filter);
    const observer = new InfiniteQueryObserver(
        client,
        query.infiniteList(filter),
    );
    try {
        await observer.refetch();
        const last = await observer.fetchNextPage();
        expect(request.mock.calls.map(([body]) => body)).toEqual([
            { ...filter, page: 1 },
            { ...filter, page: 2 },
        ]);
        expect(last.hasNextPage).toBe(false);
        expect(client.getQueryData(finite.queryKey)).toBeUndefined();
        expect(
            client.getQueryData(
                query.infiniteList({ ...filter, search: "beta" }).queryKey,
            ),
        ).toBeUndefined();
    } finally {
        client.clear();
    }
});
