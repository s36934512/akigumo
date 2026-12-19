import { TestBed } from "@angular/core/testing";
import { InfiniteQueryObserver, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { ArchiveApi } from "../api/archive.api";
import { ArchiveTrashQuery } from "./archive-trash.query";

it("keeps trash and child pages in separate caches and preserves the parent filter", async () => {
    const getTrash = vi.fn(async ({ page }: { page: number }) => ({
        pagination: { page, hasNextPage: page === 1 },
    }));
    TestBed.configureTestingModule({
        providers: [{ provide: ArchiveApi, useValue: { getTrash } }],
    });
    const client = new QueryClient();
    const query = TestBed.inject(ArchiveTrashQuery);
    const trash = query.infiniteTrash({ type: "TRASH", pageSize: 20 });
    const filter = {
        type: "TRASH_CHILDREN",
        deletionId: "deletion",
        parentId: "parent",
        pageSize: 20,
    } as const;
    const children = query.infiniteTrash(filter);

    try {
        await client.fetchInfiniteQuery(trash);
        const observer = new InfiniteQueryObserver(client, children);
        await observer.refetch();
        const result = await observer.fetchNextPage();
        expect(getTrash.mock.calls.map(([body]) => body)).toEqual([
            { type: "TRASH", page: 1, pageSize: 20 },
            { ...filter, page: 1 },
            { ...filter, page: 2 },
        ]);
        expect(result.hasNextPage).toBe(false);
        expect(client.getQueryData(trash.queryKey)?.pages).toHaveLength(1);
        expect(client.getQueryData(children.queryKey)?.pages).toHaveLength(2);
    } finally {
        client.clear();
    }
});
