import { beforeEach, expect, test, vi } from "vitest";
import { handleSearchRoute } from "#app/modules/search/api/handler.js";

const { archiveSearch, conceptSearch, graph, findArchive, findConcept } = vi.hoisted(() => ({
    archiveSearch: vi.fn(),
    conceptSearch: vi.fn(),
    graph: vi.fn(),
    findArchive: vi.fn(),
    findConcept: vi.fn(),
}));
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => ({
        search: name === "archives" ? archiveSearch : conceptSearch,
    }),
}));
vi.mock("#app/modules/search/core/graph-repository.js", () => ({ findSearchArchiveList: graph }));
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: { archive: { findMany: findArchive }, concept: { findMany: findConcept } },
}));

function requestSearch(body: object = {}) {
    return handleSearchRoute.request("/search", {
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
test.each([{ keyword: "  " }, { limit: 0 }, { limit: 51 }, { targetList: [] }])(
    "rejects invalid search %j",
    async (body) => {
        expect((await requestSearch(body)).status).toBe(400);
        expect(archiveSearch).not.toHaveBeenCalled();
    },
);
test("empty results have no synthetic total", async () => {
    const empty = { returnedCount: 0, truncated: false, resultList: [] };
    expect(await (await requestSearch()).json()).toEqual({ archive: empty, concept: empty });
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
        hits: [{ id: "z" }, { id: "d", _matchesPosition: { name: [{}], description: [{}] } }],
    });
    conceptSearch.mockResolvedValue({ hits: [{ id: "y" }, { id: "x" }, { id: "deleted" }] });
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
                    matchList: [{ source: "TEXT" }, { source: "CONCEPT", conceptId: "y" }],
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
        concept: { returnedCount: 2, truncated: false, resultList: [{ id: "y" }, { id: "x" }] },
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
    expect(await response.json()).toMatchObject({ archive: { returnedCount: 0, truncated: true } });
    expect(graph.mock.calls[0][0]).toHaveLength(100);
    expect(conceptSearch).not.toHaveBeenCalled();
});
test("concept only skips archive search", async () => {
    await requestSearch({ targetList: ["CONCEPT"] });
    expect(archiveSearch).not.toHaveBeenCalled();
    expect(conceptSearch).toHaveBeenCalledOnce();
});
test.each(["Meilisearch", "Neo4j"])("returns 503 on %s failure", async (service) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    archiveSearch.mockResolvedValue({ hits: [{ id: "a" }] });
    (service === "Neo4j" ? graph : archiveSearch).mockRejectedValue(new Error("unavailable"));
    const response = await requestSearch();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ message: "SEARCH_UNAVAILABLE" });
});
