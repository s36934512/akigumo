import {
    Component,
    computed,
    inject,
    input,
    linkedSignal,
    model,
} from "@angular/core";
import { InputTextModule } from "@openng/optimus-ui/inputtext";
import { injectInfiniteQuery } from "@tanstack/angular-query";

import { createConceptSearch } from "../../lib/concept-search";
import type { ConceptDisplayItem } from "../../model/concept.schema";
import { ConceptQuery } from "../../query/concept.query";

@Component({
    selector: "entity-concept-selector",
    imports: [InputTextModule],
    templateUrl: "./concept-selector.component.html",
    host: { class: "flex min-w-0 flex-col gap-2" },
})
export class ConceptSelectorComponent {
    private readonly conceptQuery = inject(ConceptQuery);

    readonly label = input.required<string>();
    readonly disabled = input(false);
    readonly excludeId = input<string>();
    readonly excludedList = input<ConceptDisplayItem[]>([]);
    readonly resetKey = input(0);
    readonly selectedConcept = model<ConceptDisplayItem | null>(null);
    readonly multiple = input(false);
    readonly selectedList = model<ConceptDisplayItem[]>([]);
    protected readonly selectedIdSet = computed(
        () => new Set(this.selectedList().map((item) => item.id)),
    );

    protected readonly searchKeyword = linkedSignal({
        source: this.resetKey,
        computation: () => "",
    });
    private readonly search = createConceptSearch(this.searchKeyword);
    protected readonly conceptListQuery = injectInfiniteQuery(() =>
        this.conceptQuery.infiniteList({
            showDeleted: false,
            search: this.search(),
            pageSize: 30,
        }),
    );

    protected readonly displayConceptList = computed(() => {
        const excludedSet = new Set(this.excludedList().map((item) => item.id));
        const conceptList =
            this.conceptListQuery
                .data()
                ?.pages.flatMap((page) => page.conceptList)
                .filter(
                    (item) =>
                        item.id !== this.excludeId() &&
                        !excludedSet.has(item.id),
                ) ?? [];
        const selected = this.selectedConcept();
        return selected && !conceptList.some((item) => item.id === selected.id)
            ? [selected, ...conceptList]
            : conceptList;
    });

    protected toggleConcept(concept: ConceptDisplayItem) {
        if (this.disabled()) return;
        const selected = this.selectedIdSet().has(concept.id);
        this.selectedList.update((list) =>
            selected
                ? list.filter((item) => item.id !== concept.id)
                : [...list, concept],
        );
    }

    protected selectConcept(id: string): void {
        if (this.disabled()) return;
        this.selectedConcept.set(
            this.displayConceptList().find((item) => item.id === id) ?? null,
        );
    }
}
