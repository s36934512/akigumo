import { beforeEach, expect, test, vi } from "vitest";

import { globalSearchRouter } from "#app/modules/search/global-search/global-search.handler.js";

const { archiveSearch, conceptSearch, graph, findArchive, findConcept } =
    vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }));
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => {
        switch (name) {
            case "archives":
                return { search: archiveSearch };

            case "concepts":
                return { search: conceptSearch };

            default:
                throw new Error(`Unexpected index: ${name}`);
        }
    },
}));
vi.mock("#app/modules/search/global-search/global-search.graph-repository.js", () => ({
    findSearchArchiveList: graph,
}));
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        archive: { findMany: findArchive },
        concept: { findMany: findConcept },
    },
}));

function requestSearch(body: object = {}) {
    return globalSearchRouter.request("/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ keyword: "  cloud  ", ...body }),
    });
}
beforeEach(() => {
    vi.resetAllMocks();
    archiveSearch.mockResolvedValue({ hits: [] });
    conceptSearch.mockResolvedValue({ hits: [] });
    graph.mockResolvedValue([]);
    findConcept.mockResolvedValue([]);
    findArchive.mockResolvedValue([]);
});
test.each([
    { keyword: "  " },
    { limit: 0 },
    { limit: 51 },
    { targetList: [] },
    { targetList: ["other"] },
])("rejects invalid search %j", async (body) => {
    expect((await requestSearch(body)).status).toBe(400);
    expect(archiveSearch).not.toHaveBeenCalled();
    expect(conceptSearch).not.toHaveBeenCalled();
});
test("empty results have no synthetic total", async () => {
    const empty = { returnedCount: 0, truncated: false, resultList: [] };
    expect(await (await requestSearch()).json()).toEqual({
        archive: empty,
        concept: empty,
    });
    expect(archiveSearch).toHaveBeenCalledWith("cloud", {
        offset: 0,
        limit: 101,
        showMatchesPosition: true,
    });
    expect(conceptSearch).toHaveBeenCalledWith("cloud", {
        offset: 0,
        limit: 101,
        attributesToSearchOn: ["name"],
    });
});
test("preserves index order, all sources, and breaks graph ties by match count then ID", async () => {
    archiveSearch.mockResolvedValue({
        hits: [
            { id: "z" },
            { id: "d", _matchesPosition: { name: [{}], description: [{}] } },
        ],
    });
    conceptSearch.mockResolvedValue({
        hits: [{ id: "y" }, { id: "x" }, { id: "deleted" }],
    });
    findConcept.mockResolvedValue([
        { id: "x", name: "second" },
        { id: "y", name: "first" },
    ]);
    const idList = ["d", "b", "a", "z", "c", "missing"];
    graph.mockResolvedValue(
        idList.map((id) => ({
            id,
            currentFileId: null,
            conceptIdList: ["d", "c"].includes(id) ? ["y", "x"] : ["y"],
        })),
    );
    findArchive.mockResolvedValue(idList.slice(0, -1).map((id) => ({ id })));
    const response = await requestSearch({ limit: 4 });
    expect(await response.json()).toMatchObject({
        archive: {
            returnedCount: 4,
            truncated: true,
            resultList: [
                {
                    archive: { id: "z" },
                    matchList: [
                        { source: "UNSPECIFIED" },
                        { source: "CONCEPT", conceptId: "y" },
                    ],
                },
                {
                    archive: { id: "d" },
                    matchList: [
                        { source: "NAME" },
                        { source: "DESCRIPTION" },
                        { source: "CONCEPT", conceptId: "y" },
                        { source: "CONCEPT", conceptId: "x" },
                    ],
                },
                { archive: { id: "c" } },
                { archive: { id: "a" } },
            ],
        },
        concept: {
            returnedCount: 2,
            truncated: false,
            resultList: [{ id: "y" }, { id: "x" }],
        },
    });
    expect(graph).toHaveBeenCalledExactlyOnceWith(["z", "d"], ["y", "x"]);
    expect(findArchive).toHaveBeenCalledOnce();
    expect(findConcept).toHaveBeenCalledOnce();
});
test("reports index overflow even if every candidate is stale", async () => {
    archiveSearch.mockResolvedValue({
        hits: Array.from({ length: 101 }, (_, id) => ({ id: String(id) })),
    });
    const response = await requestSearch({
        targetList: ["ARCHIVE"],
        includeConceptArchives: false,
    });
    expect(await response.json()).toMatchObject({
        archive: { returnedCount: 0, truncated: true },
    });
    expect(graph.mock.calls[0][0]).toHaveLength(100);
    expect(conceptSearch).not.toHaveBeenCalled();
});
test("concept only restores index order without archive or graph queries", async () => {
    conceptSearch.mockResolvedValue({
        hits: [{ id: "z" }, { id: "deleted" }, { id: "a" }],
    });
    findConcept.mockResolvedValue([{ id: "a" }, { id: "z" }]);
    const response = await requestSearch({ targetList: ["CONCEPT"], limit: 1 });
    expect(await response.json()).toEqual({
        archive: { resultList: [], returnedCount: 0, truncated: false },
        concept: {
            resultList: [{ id: "z" }],
            returnedCount: 1,
            truncated: true,
        },
    });
    expect(archiveSearch).not.toHaveBeenCalled();
    expect(graph).not.toHaveBeenCalled();
    expect(findArchive).not.toHaveBeenCalled();
    expect(conceptSearch).toHaveBeenCalledOnce();
});
test("ranks related archives by the best valid concept even if reasons arrive out of order", async () => {
    conceptSearch.mockResolvedValue({
        hits: [{ id: "top" }, { id: "middle" }, { id: "last" }],
    });
    findConcept.mockResolvedValue([
        { id: "last" },
        { id: "middle" },
        { id: "top" },
    ]);
    graph.mockResolvedValue([
        { id: "a", currentFileId: null, conceptIdList: ["middle"] },
        { id: "b", currentFileId: null, conceptIdList: ["last", "top"] },
        { id: "c", currentFileId: null, conceptIdList: ["missing"] },
    ]);
    findArchive.mockResolvedValue([{ id: "a" }, { id: "b" }, { id: "c" }]);
    const response = await requestSearch({ targetList: ["ARCHIVE"] });
    expect(await response.json()).toMatchObject({
        archive: {
            returnedCount: 2,
            truncated: false,
            resultList: [{ archive: { id: "b" } }, { archive: { id: "a" } }],
        },
        concept: { resultList: [], returnedCount: 0, truncated: false },
    });
});
test("concept overflow propagates only to groups using that index", async () => {
    const hitList = Array.from({ length: 101 }, (_, id) => ({
        id: String(id),
    }));
    conceptSearch.mockResolvedValue({ hits: hitList });
    findConcept.mockResolvedValue([{ id: "9" }]);
    const expanded = await requestSearch({ targetList: ["ARCHIVE"] });
    expect(await expanded.json()).toMatchObject({
        archive: { returnedCount: 0, truncated: true },
        concept: { returnedCount: 0, truncated: false },
    });
    expect(findConcept.mock.calls[0][0].where.id.in).toHaveLength(100);
    expect(graph).toHaveBeenCalledWith([], ["9"]);

    const separate = await requestSearch({ includeConceptArchives: false });
    expect(await separate.json()).toMatchObject({
        archive: { returnedCount: 0, truncated: false },
        concept: { returnedCount: 1, truncated: true },
    });
});
test("graph truncation survives stale archive filtering", async () => {
    archiveSearch.mockResolvedValue({ hits: [{ id: "gone" }] });
    graph.mockResolvedValue([
        { id: "gone", truncated: true, conceptIdList: [], currentFileId: null },
    ]);
    expect(await (await requestSearch()).json()).toMatchObject({
        archive: { resultList: [], returnedCount: 0, truncated: true },
    });
});
test.each(["Meilisearch", "Neo4j"])(
    "returns 503 on %s failure",
    async (service) => {
        vi.spyOn(console, "error").mockImplementation(() => {});
        archiveSearch.mockResolvedValue({ hits: [{ id: "a" }] });
        (service === "Neo4j" ? graph : archiveSearch).mockRejectedValue(
            new Error("unavailable"),
        );
        const response = await requestSearch();
        expect(response.status).toBe(503);
        expect(await response.json()).toEqual({
            message: "SEARCH_UNAVAILABLE",
        });
    },
);
