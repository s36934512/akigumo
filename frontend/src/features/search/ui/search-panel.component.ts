import { Component, inject, output, signal } from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import { injectQuery } from "@tanstack/angular-query";
import { debounceTime, distinctUntilChanged } from "rxjs";

import { SearchQuery } from "../query/search.query";

@Component({
    selector: "feature-search-panel",
    templateUrl: "./search-panel.component.html",
})
export class SearchPanelComponent {
    private readonly router = inject(Router);
    private readonly searchOptions = inject(SearchQuery);

    readonly close = output<void>();

    protected readonly queryText = signal("");

    private readonly debouncedQueryText = toSignal(
        toObservable(this.queryText).pipe(
            debounceTime(300),
            distinctUntilChanged(),
        ),
        { initialValue: "" },
    );

    protected readonly searchQuery = injectQuery(() => {
        const input = this.debouncedQueryText().trim();

        return {
            ...this.searchOptions.results(input),
            enabled: input.length > 0,
        };
    });

    protected onQueryChange(value: string): void {
        this.queryText.set(value);
    }

    protected async onResultSelect(
        entityType: "archive" | "concept",
        id: string,
    ): Promise<void> {
        this.close.emit();

        if (entityType === "archive") {
            await this.router.navigate(["/archive", id]);
            return;
        }

        await this.router.navigate(["/ontology"], {
            queryParams: { conceptId: id },
        });
    }
}
