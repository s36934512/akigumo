import { ArchiveImpressionDirective } from "#app/entities/activity";
import { Component, computed, inject, output, signal } from "@angular/core";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import { Router } from "@angular/router";
import { injectQuery } from "@tanstack/angular-query";
import { debounceTime, distinctUntilChanged } from "rxjs";

import { ArchiveListItemComponent } from "#app/entities/archive";
import { OverlayCoordinatorService } from "#app/shared/ui/overlay-panel";
import { SearchQuery } from "../query/search.query";

@Component({
    selector: "feature-search-panel",
    imports: [ArchiveImpressionDirective, ArchiveListItemComponent],
    providers: [OverlayCoordinatorService],
    templateUrl: "./search-panel.component.html",
})
export class SearchPanelComponent {
    private readonly router = inject(Router);
    private readonly searchOptions = inject(SearchQuery);

    readonly close = output<void>();

    protected readonly categoryList = ["全部", "Archive", "Concept"] as const;
    protected readonly category = signal<(typeof this.categoryList)[number]>("全部");
    protected readonly queryText = signal("");

    protected readonly debouncedQueryText = toSignal(
        toObservable(this.queryText).pipe(debounceTime(300), distinctUntilChanged()),
        { initialValue: "" },
    );

    protected readonly searchQuery = injectQuery(() => {
        const input = this.debouncedQueryText().trim();

        return {
            ...this.searchOptions.results(input),
            enabled: input.length > 0,
        };
    });

    protected readonly archiveGroup = computed(() =>
        this.category() === "Concept" ? undefined : this.searchQuery.data()?.archive,
    );
    protected readonly conceptGroup = computed(() =>
        this.category() === "Archive" ? undefined : this.searchQuery.data()?.concept,
    );

    protected closeFromInput(event: KeyboardEvent) {
        if (event.key === "Escape" && !event.isComposing && event.keyCode !== 229) {
            event.preventDefault();
            this.close.emit();
        }
    }

    protected onQueryChange(value: string): void {
        this.queryText.set(value);
    }

    protected async onResultSelect(entityType: "archive" | "concept", id: string): Promise<void> {
        this.close.emit();

        if (entityType === "archive") {
            await this.router.navigate(["/archive", id], { state: { activitySource: "SEARCH" } });
            return;
        }

        await this.router.navigate(["/ontology"], {
            queryParams: { conceptId: id },
        });
    }
}
