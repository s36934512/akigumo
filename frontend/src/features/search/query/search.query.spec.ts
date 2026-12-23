import { TestBed } from "@angular/core/testing";
import { QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { SearchService } from "#app/shared/api";
import { SearchQuery } from "./search.query";

it("uses the trimmed keyword for both the request and the search cache", async () => {
    const group = { resultList: [], returnedCount: 0, truncated: false };
    const response = { archive: group, concept: group };
    const search = vi.fn().mockResolvedValue(response);
    TestBed.configureTestingModule({
        providers: [{ provide: SearchService, useValue: { postApiV1Search: search } }],
    });
    const client = new QueryClient();
    const query = TestBed.inject(SearchQuery);
    try {
        await client.fetchQuery(query.results("  book  "));
        expect(search).toHaveBeenCalledWith({
            keyword: "book",
            targetList: ["ARCHIVE", "CONCEPT"],
            limit: 20,
            includeConceptArchives: true,
        });
        expect(client.getQueryData(["search", "book"])).toEqual(response);
    } finally {
        client.clear();
    }
});
