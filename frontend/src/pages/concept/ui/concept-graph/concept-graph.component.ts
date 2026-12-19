import { Component, computed, inject, input, output } from "@angular/core";
import { injectInfiniteQuery } from "@tanstack/angular-query";

import {
    ConceptQuery,
    type RelationshipEntityReference,
} from "#app/entities/concept";
import { ConceptExplorerComponent } from "#app/widgets/concept-explorer";

import { mapResolverToElements } from "../../model/relationship.adapter";

@Component({
    selector: "page-concept-graph",
    imports: [ConceptExplorerComponent],
    templateUrl: "./concept-graph.component.html",
    host: { class: "relative block min-h-0 min-w-0 flex-1 overflow-hidden" },
})
export class ConceptGraphComponent {
    private readonly conceptQuery = inject(ConceptQuery);

    readonly selectedNode =
        input.required<RelationshipEntityReference | null>();
    readonly conceptId = input.required<string | null>();
    readonly nodeSelect = output<RelationshipEntityReference>();
    readonly nodeDoubleClick = output<RelationshipEntityReference>();
    readonly nodeMiddleClick = output<RelationshipEntityReference>();
    readonly rootOpen = output<void>();

    protected readonly rootQuery = injectInfiniteQuery(() => ({
        ...this.conceptQuery.root(),
        enabled: !this.conceptId(),
    }));
    protected readonly neighborsQuery = injectInfiniteQuery(() => ({
        ...this.conceptQuery.neighbors(this.conceptId() ?? ""),
        enabled: !!this.conceptId(),
    }));
    protected readonly graphQuery = computed(() =>
        this.conceptId() ? this.neighborsQuery : this.rootQuery,
    );
    protected readonly graphElements = computed(() => {
        if (this.conceptId()) {
            const pageList = this.neighborsQuery.data()?.pages ?? [];
            return mapResolverToElements(
                pageList.flatMap((page) => page.nodeList),
                pageList.flatMap((page) => page.statementList),
            );
        }
        return mapResolverToElements(
            this.rootQuery
                .data()
                ?.pages.flatMap((page) => [
                    ...page.isolated.nodeList,
                    ...page.keyOnly.nodeList,
                ]) ?? [],
            [],
        );
    });
}
