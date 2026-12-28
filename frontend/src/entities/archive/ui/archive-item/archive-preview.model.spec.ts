import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { ArchiveApi, type ArchiveScope } from "../../api/archive.api";
import type { ArchiveListItem } from "../../model/archive.schema";
import { archivePreviewConfig } from "../../query/archive-preview.query";
import { injectArchivePreviewModel } from "./archive-preview.model";

function createItem(id: string, currentFileId: string | null): ArchiveListItem {
    return {
        archive: {
            id,
            name: id,
            description: null,
            type: currentFileId ? "FILE_CONTAINER" : "COLLECTION",
            metadata: null,
            createdAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
        },
        currentFileId,
    };
}

function createPage(id: string, nextCursor: string | null = null) {
    return {
        archiveList: [createItem(id, id)],
        pagination: {
            hasNextPage: !!nextCursor,
            nextCursor,
            hasPreviousPage: false,
        },
    };
}

function createPreviewModel(initialItem: ArchiveListItem, resumeFileId?:string) {
    const item = signal(initialItem);
    const scope = signal<ArchiveScope | undefined>(undefined);
    const query = vi.fn();
    const getCover = vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }));
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => new QueryClient()),
            { provide: ArchiveApi, useValue: { query, getCover } },
        ],
    });
    const preview = TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope, resumeFileId?signal(resumeFileId):undefined),
    );
    return { item, scope, preview, query, getCover };
}

describe("archive preview model", () => {
    it("keeps cover and preview errors independent and scoped to the failed file", () => {
        const { item, preview } = createPreviewModel(
            createItem("archive", "file"),
        );
        preview.open();
        expect(preview.canNavigate()).toBe(false);
        preview.markCoverError();
        expect(preview.coverUrl()).toBeNull();
        expect(preview.url()).toBe("/api/v1/raw/file");
        preview.markPreviewError();
        expect(preview.url()).toBeNull();

        item.set(createItem("archive", "replacement"));
        expect(preview.coverUrl()).toBe("/api/v1/raw/replacement");
        expect(preview.url()).toBe("/api/v1/raw/replacement");
    });

    it("skips duplicate pages, wraps around and stops switching after close", async () => {
        const { preview, query } = createPreviewModel(
            createItem("collection", null),
        );
        query
            .mockResolvedValueOnce(createPage("first", "next"))
            .mockResolvedValueOnce(createPage("first", "last"))
            .mockResolvedValueOnce(createPage("second"));
        TestBed.tick();
        await vi.waitFor(() =>
            expect(preview.coverUrl()).toBe("/api/v1/raw/cover"),
        );
        preview.open();
        TestBed.tick();
        await vi.waitFor(() => expect(preview.canNavigate()).toBe(true));

        await preview.movePreview(1);
        expect(preview.name()).toBe("second");
        await preview.movePreview(1);
        expect(preview.name()).toBe("first");
        await preview.movePreview(-1);
        expect(preview.name()).toBe("second");

        preview.close();
        expect(preview.canNavigate()).toBe(false);
        await preview.movePreview(1);
        expect(preview.name()).toBe("second");
    });
});

describe("preview wheel at the first file", () => {
    it("preloads two pages and wraps from file 1 to file 97, skipping a trailing empty file", async () => {
        const { preview, query } = createPreviewModel(
            createItem("collection", null),
        );
        function createFilePage(
            start: number,
            count: number,
            cursor: string | null,
        ) {
            const page = createPage("file", cursor);
            page.archiveList = Array.from({ length: count }, (_, index) => {
                const id = String(start + index);
                return createItem(id, id);
            });
            return page;
        }

        const lastPage = createFilePage(91, 7, null);
        lastPage.archiveList.push(createItem("98", null));
        query
            .mockResolvedValueOnce(createFilePage(1, 30, "second"))
            .mockResolvedValueOnce(createFilePage(31, 30, "third"))
            .mockResolvedValueOnce(createFilePage(61, 30, "last"))
            .mockResolvedValueOnce(lastPage);
        TestBed.tick();
        await vi.waitFor(() =>
            expect(preview.coverUrl()).toBe("/api/v1/raw/cover"),
        );
        preview.open();
        TestBed.tick();
        await vi.waitFor(() => expect(query).toHaveBeenCalledTimes(3));
        expect(preview.name()).toBe("1");
        await preview.movePreview(-1);
        expect(preview.name()).toBe("97");
        expect(preview.url()).toBe("/api/v1/raw/97");
        await preview.movePreview(-1);
        expect(preview.name()).toBe("96");
        await preview.movePreview(1);
        await preview.movePreview(1);
        expect(preview.name()).toBe("1");
        expect(query.mock.calls.map(([, cursor]) => cursor)).toEqual([
            null,
            "second",
            "third",
            "last",
        ]);
    });

    it("shares an outstanding preload and cancels the wrap after closing and reopening", async () => {
        const { preview, query } = createPreviewModel(
            createItem("collection", null),
        );
        let finishPage: (value: unknown) => void = () => {};
        query
            .mockResolvedValueOnce(createPage("first", "next"))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishPage = resolve;
                }),
            );
        TestBed.tick();
        await vi.waitFor(() =>
            expect(preview.coverUrl()).toBe("/api/v1/raw/cover"),
        );
        preview.open();
        TestBed.tick();
        await vi.waitFor(() => expect(query).toHaveBeenCalledTimes(2));
        const pending = preview.movePreview(-1);
        preview.close();
        preview.open();
        finishPage(createPage("last"));
        await pending;
        expect(preview.name()).toBe("first");
        expect(query).toHaveBeenCalledTimes(2);
    });
});

describe("preview cursor window", () => {
    async function openLongPreview() {
        const { preview, query } = createPreviewModel(
            createItem("collection", null),
        );
        const pageMap = new Map<string | null, number>([[null, 0]]);
        const nextList = ["B", "C", "D", "E", "F", "G", "H", "I", null];
        const previousList = [
            null,
            "backA",
            "backB",
            "backC",
            "backD",
            "backE",
            "backF",
            "backG",
            "backH",
        ];
        nextList.forEach((cursor, index) => {
            if (cursor) pageMap.set(cursor, index + 1);
        });
        previousList.forEach((cursor, index) => {
            if (cursor) pageMap.set(cursor, index - 1);
        });
        const cursorList: (string | null)[] = [];
        query.mockImplementation(
            async (_filter: unknown, cursor: string | null) => {
                const index = pageMap.get(cursor);
                if (index === undefined) throw new Error("Unexpected cursor");
                cursorList.push(cursor);
                const archiveList = Array.from(
                    { length: index === 8 ? 7 : 30 },
                    (_, offset) => {
                        const id = String(index * 30 + offset + 1);
                        return createItem(id, id);
                    },
                );
                return {
                    archiveList,
                    pagination: {
                        total: 247,
                        pageSize: 30,
                        nextCursor: nextList[index],
                        previousCursor: previousList[index],
                        hasNextPage: index < 8,
                        hasPreviousPage: index > 0,
                    },
                };
            },
        );
        TestBed.tick();
        await vi.waitFor(() =>
            expect(preview.coverUrl()).toBe("/api/v1/raw/cover"),
        );
        preview.open();
        TestBed.tick();
        await vi.waitFor(() => expect(preview.name()).toBe("1"));
        return { preview, cursorList };
    }

    it.each([
        { forward: 2, backward: 2 },
        { forward: 0, backward: 0 },
        { forward: 1, backward: 2 },
    ])(
        "crosses 30, 60, 90 and evicted pages with depth $forward/$backward",
        async (depth) => {
            const originalConfig = archivePreviewConfig.prefetch;
            archivePreviewConfig.prefetch = depth;
            try {
                const { preview, cursorList } = await openLongPreview();
                expect(cursorList).toEqual(
                    [null, "B", "C"].slice(0, depth.forward + 1),
                );
                for (let id = 2; id <= 181; id++) {
                    await preview.movePreview(1);
                    expect(preview.name()).toBe(String(id));
                }
                if (depth.backward) {
                    await vi.waitFor(() =>
                        expect(cursorList).toContain("backB"),
                    );
                    expect(cursorList).toContain("backA");
                } else {
                    expect(cursorList).not.toContain("backB");
                }
                expect(preview.name()).toBe("181");
                for (let id = 180; id >= 1; id--) {
                    await preview.movePreview(-1);
                    expect(preview.name()).toBe(String(id));
                }
                expect(
                    cursorList.filter((cursor) => cursor === "backB"),
                ).toHaveLength(1);
                await preview.movePreview(-1);
                expect(preview.name()).toBe("247");
                await preview.movePreview(1);
                expect(preview.name()).toBe("1");
            } finally {
                archivePreviewConfig.prefetch = originalConfig;
            }
        },
    );

    it("serializes wheel changes across a pending eviction and wrap", async () => {
        const { preview } = await openLongPreview();
        const observedIdList: (string | null)[] = [];
        const directionList: (1 | -1)[] = [-1, 1, -1, -1, 1];
        await Promise.all(
            directionList.map(async (direction) => {
                await preview.movePreview(direction);
                observedIdList.push(preview.name());
            }),
        );
        expect(observedIdList).toEqual(["247", "1", "247", "246", "247"]);
    });
});

describe("preview boundaries and replacement", () => {
    it("cycles through an ordered cover group and skips failed images", async () => {
        const { preview, getCover } = createPreviewModel(
            createItem("work", null),
        );
        getCover.mockResolvedValue({
            coverList: [{ fileId: "a" }, { fileId: "b" }],
        });
        TestBed.tick();
        await vi.waitFor(() =>
            expect(preview.coverUrl()).toBe("/api/v1/raw/a"),
        );
        expect(getCover).toHaveBeenCalledExactlyOnceWith("work", false);
        preview.nextCover();
        expect(preview.coverUrl()).toBe("/api/v1/raw/b");
        preview.markCoverError();
        expect(preview.coverUrl()).toBe("/api/v1/raw/a");
    });

    it("locates a file by archive ID beyond the structural window and navigates both ways", async () => {
        const { scope, preview, query } = createPreviewModel(
            createItem("7", "image"),
        );
        scope.set({ type: "PARENT", parentId: "book" });
        query.mockImplementation(async (_filter, cursor) => {
            const index = Number(cursor ?? 1);
            const page = createPage(
                String(index),
                index < 8 ? String(index + 1) : null,
            );
            return {
                ...page,
                pagination: {
                    ...page.pagination,
                    hasPreviousPage: index > 1,
                    previousCursor: index > 1 ? String(index - 1) : null,
                },
            };
        });
        preview.open();
        await vi.waitFor(() => {
            TestBed.tick();
            expect(preview.canNavigate()).toBe(true);
        });
        expect(preview.name()).toBe("7");
        await preview.movePreview(1);
        expect(preview.name()).toBe("8");
        await preview.movePreview(-1);
        await preview.movePreview(-1);
        expect(preview.name()).toBe("6");
        for (const [filter] of query.mock.calls) {
            expect(filter.scope).toEqual(scope());
            expect(filter.sort).toBeUndefined();
        }
    });

    it("skips an unpreviewable first page and stops on a repeated empty cursor", async () => {
        const { preview, query, getCover } = createPreviewModel(
            createItem("book", null),
        );
        getCover.mockResolvedValueOnce({ coverList: [] });
        const empty = {
            ...createPage("empty", "loop"),
            archiveList: [createItem("empty", null)],
        };
        query
            .mockResolvedValueOnce({
                ...empty,
                pagination: { ...empty.pagination, nextCursor: "file" },
            })
            .mockResolvedValueOnce(createPage("visible", "loop"))
            .mockResolvedValue(empty);

        TestBed.tick();
        preview.open();
        TestBed.tick();
        await vi.waitFor(() => expect(preview.canNavigate()).toBe(true));
        expect(preview.coverUrl()).toBeNull();
        expect(preview.name()).toBeNull();

        await preview.movePreview(1);
        expect(preview.name()).toBe("visible");
        await preview.movePreview(1);
        expect(preview.url()).toBe("/api/v1/raw/visible");
        expect(query.mock.calls.map(([, cursor]) => cursor)).toEqual([
            null,
            "file",
            "loop",
        ]);
    });

    it("discards queued wheel moves when the same view switches parents during an outstanding page", async () => {
        const { item, preview, query } = createPreviewModel(
            createItem("old", null),
        );
        let finish!: (page: ReturnType<typeof createPage>) => void;
        query
            .mockResolvedValueOnce(createPage("first", "next"))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finish = resolve;
                }),
            );
        TestBed.tick();
        preview.open();
        TestBed.tick();
        await vi.waitFor(() => expect(query).toHaveBeenCalledTimes(2));

        const pending = [preview.movePreview(1), preview.movePreview(1)];
        const newPage = createPage("new-first");
        newPage.archiveList.push(createItem("new-second", "new-second"));
        query.mockResolvedValue(newPage);
        item.set(createItem("new", null));
        TestBed.tick();
        await vi.waitFor(() => expect(preview.name()).toBe("new-first"));
        finish(createPage("obsolete"));
        await Promise.all(pending);

        expect(preview.coverUrl()).toBe("/api/v1/raw/new-cover");
        expect(preview.name()).toBe("new-first");
        await preview.movePreview(1);
        expect(preview.name()).toBe("new-second");
    });
});

it.each([
    ["saved", "saved"],
    ["removed", "first"],
])(
    "resumes %s by stable file ID after reordering or falls back safely",
    async (saved, expected) => {
        const { preview, query } = createPreviewModel(createItem("work", null), saved);
        query
            .mockResolvedValueOnce(createPage("first", "next"))
            .mockResolvedValueOnce({
                ...createPage("second"),
                archiveList: [createItem("other", "second"), createItem("child", "saved")],
            });
        preview.open();
        TestBed.tick();
        await vi.waitFor(() => {
            TestBed.tick();
            expect(preview.fileId()).toEqual(expected);
        });
        expect(preview.archiveId()).toEqual("work");
        expect(query.mock.calls.map(([, cursor]) => cursor)).toEqual([null, "next"]);
    },
);
