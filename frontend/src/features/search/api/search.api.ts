import { inject, Service } from "@angular/core";
import { SearchService } from "#app/shared/api";

@Service()
export class SearchApi {
    private readonly api = inject(SearchService);

    search(keyword: string) {
        return this.api.postApiV1Search({
            keyword,
            targetList: ["ARCHIVE", "CONCEPT"],
            includeConceptArchives: true,
            limit: 20,
        });
    }
}
