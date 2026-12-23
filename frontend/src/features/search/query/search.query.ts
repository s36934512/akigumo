import { inject, Service } from "@angular/core";
import { queryOptions } from "@tanstack/angular-query";

import { SearchApi } from "../api/search.api";

@Service()
export class SearchQuery {
    private readonly api = inject(SearchApi);

    results(input: string) {
        const keyword = input.trim();
        return queryOptions({
            queryKey: ["search", keyword],
            queryFn: () => this.api.search(keyword),
            retry: false,
        });
    }
}
