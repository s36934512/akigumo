import { TestBed } from "@angular/core/testing";
import { QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DefaultService } from "#app/shared/api";
import { SearchQuery } from "./search.query";

it("uses the trimmed keyword for both the request and the search cache", async () => {
    const search = vi.fn().mockResolvedValue({ resultList: [] });
    TestBed.configureTestingModule({
        providers: [
            { provide: DefaultService, useValue: { getApiV1Search: search } },
        ],
    });
    const client = new QueryClient();
    const query = TestBed.inject(SearchQuery);
    try {
        await client.fetchQuery(query.results("  book  "));
        expect(search).toHaveBeenCalledWith({
            q: "book",
            type: "all",
            limit: 20,
            offset: 0,
        });
        expect(client.getQueryData(["search", "book"])).toEqual({
            resultList: [],
        });
    } finally {
        client.clear();
    }
});
