import {
    Component,
    computed,
    inject,
    linkedSignal,
    signal,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute } from "@angular/router";
import { MessageService } from "@openng/optimus-ui/api";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { injectInfiniteQuery } from "@tanstack/angular-query";
import { map } from "rxjs";

import {
    ConceptQuery,
    createConceptSearch,
    type RelationshipEntityReference,
} from "#app/entities/concept";
import { CreateConceptDialogComponent } from "#app/features/create-concept";
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail";

import { ConceptDetailComponent } from "./concept-detail/concept-detail.component";
import { ConceptGraphComponent } from "./concept-graph/concept-graph.component";

@Component({
    selector: "page-concept",
    imports: [
        ConceptGraphComponent,
        ConceptDetailComponent,
        ArchiveDetailPanelComponent,
    ],
    templateUrl: "./concept-page.component.html",
    providers: [DialogService, MessageService],
})
export class ConceptPageComponent {
    private readonly dialogService = inject(DialogService);
    private readonly conceptQuery = inject(ConceptQuery);
    private readonly routeConceptId = toSignal(
        inject(ActivatedRoute).queryParamMap.pipe(
            map((params) => params.get("conceptId")),
        ),
        { initialValue: null },
    );

    protected readonly selectedNode =
        linkedSignal<RelationshipEntityReference | null>(() => {
            const id = this.routeConceptId();
            return id ? { entityType: "CONCEPT", id } : null;
        });
    protected readonly conceptId = computed(() => {
        const node = this.selectedNode();
        return node?.entityType === "CONCEPT" ? node.id : null;
    });

    protected readonly searchTerm = signal("");
    protected readonly viewMode = signal<"list" | "graph">("list");
    private readonly search = createConceptSearch(this.searchTerm);
    protected readonly conceptListQuery = injectInfiniteQuery(() => ({
        ...this.conceptQuery.infiniteList({
            search: this.search(),
            showDeleted: false,
            pageSize: 30,
        }),
        enabled: this.viewMode() === "list",
    }));
    protected readonly conceptList = computed(
        () =>
            this.conceptListQuery
                .data()
                ?.pages.flatMap((page) => page.conceptList) ?? [],
    );

    protected readonly listedConcept = computed(() => {
        const id = this.conceptId();
        return this.conceptList().find((concept) => concept.id === id);
    });

    protected selectNode(node: RelationshipEntityReference): void {
        const deselect =
            node.entityType === "CONCEPT" && node.id === this.conceptId();
        this.selectedNode.set(deselect ? null : node);
    }

    protected onCreateConcept(): void {
        this.dialogService.open(CreateConceptDialogComponent, {
            header: "新增 Concept",
            width: "40rem",
            modal: true,
        });
    }
}
