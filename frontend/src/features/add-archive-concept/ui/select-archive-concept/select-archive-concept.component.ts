import {
    Component,
    computed,
    inject,
    input,
    output,
    signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ButtonModule } from "@openng/optimus-ui/button";
import { CheckboxModule } from "@openng/optimus-ui/checkbox";
import { injectInfiniteQuery } from "@tanstack/angular-query";

import { ConceptQuery, createConceptSearch } from "#app/entities/concept";

@Component({
    selector: "feature-select-archive-concept",
    imports: [FormsModule, ButtonModule, CheckboxModule],
    templateUrl: "./select-archive-concept.component.html",
})
export class SelectArchiveConceptComponent {
    private readonly conceptQuery = inject(ConceptQuery);

    readonly existingConceptIdList = input.required<string[]>();
    readonly disabled = input(false);
    readonly immediate = input(false);
    readonly conceptPicked = output<{id:string;name:string}>();

    readonly selectionChange = output<string[]>();

    readonly searchKeyword = signal("");
    readonly selectedConceptIdSet = signal(new Set<string>());

    private readonly search = createConceptSearch(this.searchKeyword);
    readonly conceptListQuery = injectInfiniteQuery(() =>
        this.conceptQuery.infiniteList({
            showDeleted: false,
            search: this.search(),
            pageSize: 30,
        }),
    );

    readonly conceptList = computed(() => {
        const existingConceptIdSet = new Set(this.existingConceptIdList());

        return (
            this.conceptListQuery
                .data()
                ?.pages.flatMap((page) => page.conceptList) ?? []
        ).filter((concept) => !existingConceptIdSet.has(concept.id));
    });

    setSearchKeyword(keyword: string): void {
        this.searchKeyword.set(keyword);
    }

    toggleSelection(conceptId: string): void {
        if (this.disabled()) return;
        const selectedConceptIdSet = new Set(this.selectedConceptIdSet());

        if (selectedConceptIdSet.has(conceptId)) {
            selectedConceptIdSet.delete(conceptId);
        } else {
            selectedConceptIdSet.add(conceptId);
        }

        this.selectedConceptIdSet.set(selectedConceptIdSet);
        this.selectionChange.emit([...selectedConceptIdSet]);
    }

    loadNextPage(): void {
        const query = this.conceptListQuery;

        if (query.hasNextPage() && !query.isFetching()) {
            query.fetchNextPage();
        }
    }
}
