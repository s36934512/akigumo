import { Component, computed, inject, input, output } from "@angular/core";
import { injectInfiniteQuery } from "@tanstack/angular-query";
import type { ElementsDefinition } from "cytoscape";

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

    readonly includeEquivalent = input(false);
    readonly relationships = input<ElementsDefinition>({
        nodes: [],
        edges: [],
    });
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
        ...this.conceptQuery.neighbors(
            this.conceptId() ?? "",
            this.includeEquivalent(),
        ),
        enabled: !!this.conceptId(),
    }));
    protected readonly graphQuery = computed(() =>
        this.conceptId() ? this.neighborsQuery : this.rootQuery,
    );
    protected readonly graphElements = computed(() => {
        if (this.conceptId()) {
            const pageList = this.neighborsQuery.data()?.pages ?? [];
            const graph = mapResolverToElements(
                pageList.flatMap((page) => page.nodeList),
                pageList.flatMap((page) => page.statementList),
            );
            const edgeList = this.relationships().edges.filter(
                (edge) => edge.data["edgeType"] === "EQUIVALENT",
            );
            const endpointSet = new Set(
                edgeList.flatMap((edge) => [
                    edge.data.source,
                    edge.data.target,
                ]),
            );
            const nodeSet = new Set(graph.nodes.map((node) => node.data.id));
            for (const node of this.relationships().nodes) {
                if (
                    node.data.id &&
                    endpointSet.has(node.data.id) &&
                    !nodeSet.has(node.data.id)
                )
                    graph.nodes.push(node);
            }
            graph.edges.push(...edgeList);
            return graph;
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
