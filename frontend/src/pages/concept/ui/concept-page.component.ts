import { Location } from "@angular/common";
import {
    Component,
    computed,
    effect,
    inject,
    linkedSignal,
    signal,
} from "@angular/core";
import { toSignal } from "@angular/core/rxjs-interop";
import { ActivatedRoute, Router } from "@angular/router";
import { MessageService } from "@openng/optimus-ui/api";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { injectInfiniteQuery, injectQuery } from "@tanstack/angular-query";
import { map } from "rxjs";
import {
    ConceptQuery,
    ConceptSchema,
    createConceptSearch,
    type RelationshipEntityReference,
} from "#app/entities/concept";
import { CreateConceptDialogComponent } from "#app/features/create-concept";
import { EditEquivalenceComponent } from "#app/features/edit-equivalence";
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail";
import { ConceptExplorerComponent } from "#app/widgets/concept-explorer";

import { injectInteractionDialogService } from "#app/shared/ui/interaction-dialog";
import { toRelationshipElements } from "../model/relationship.adapter";
import { ConceptDetailComponent } from "./concept-detail/concept-detail.component";
import { ConceptGraphComponent } from "./concept-graph/concept-graph.component";

@Component({
    selector: "page-concept",
    imports: [
        EditEquivalenceComponent,
        ConceptGraphComponent,
        ConceptExplorerComponent,
        ConceptDetailComponent,
        ArchiveDetailPanelComponent,
    ],
    templateUrl: "./concept-page.component.html",
    providers: [DialogService, MessageService],
})
export class ConceptPageComponent {
    private readonly dialogService = injectInteractionDialogService();
    private readonly router = inject(Router);
    private readonly location = inject(Location);
    private readonly conceptQuery = inject(ConceptQuery);
    private readonly routeConceptId = toSignal(
        inject(ActivatedRoute).queryParamMap.pipe(
            map((params) => params.get("conceptId")),
        ),
        { initialValue: null },
    );

    // 只有切換探索的 Concept 或返回根節點才更換圖譜查詢。
    protected readonly graphConceptId = linkedSignal(this.routeConceptId);
    protected readonly selectedNode =
        linkedSignal<RelationshipEntityReference | null>(() => {
            const id = this.graphConceptId();
            return id ? { entityType: "CONCEPT", id } : null;
        });
    protected readonly conceptId = computed(() => {
        const node = this.selectedNode();
        return node?.entityType === "CONCEPT" ? node.id : null;
    });

    protected readonly includeEquivalent = signal(false);
    protected readonly selection = signal(new Map<string, string>());
    protected toggleSelection(id: string, name: string) {
        const next = new Map(this.selection());
        if (next.has(id)) next.delete(id);
        else next.set(id, name);
        this.selection.set(next);
    }
    protected clearSelection() {
        this.selection.set(new Map());
    }
    protected readonly searchTerm = signal("");
    protected readonly viewMode = signal<"list" | "graph">("list");
    private readonly search = createConceptSearch(this.searchTerm);
    protected readonly conceptListQuery = injectInfiniteQuery(() => ({
        ...this.conceptQuery.infiniteList({
            search: this.search(),
            ...(this.includeEquivalent() ? { includeEquivalent: true } : {}),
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

    protected readonly relationshipQuery = injectQuery(() => ({
        ...this.conceptQuery.relationship(
            this.graphConceptId() ?? "",
            this.includeEquivalent(),
        ),
        enabled: !!this.graphConceptId(),
    }));
    protected readonly relationshipElements = computed(() => {
        const response = this.relationshipQuery.data();
        return response
            ? toRelationshipElements(response)
            : { nodes: [], edges: [] };
    });
    private readonly detail = computed(() => {
        const id = this.graphConceptId();
        return this.relationshipQuery
            .data()
            ?.conceptList.find((item) => item.id === id);
    });
    protected readonly selectedConcept = computed(() => {
        const result = ConceptSchema.safeParse(this.detail());
        const id = this.conceptId();
        const concept = result.success
            ? result.data
            : this.conceptList().find((item) => item.id === id);
        return concept && !concept.deletedAt ? concept : null;
    });

    constructor() {
        effect(() => {
            if (this.detail()?.["deletedAt"]) this.graphConceptId.set(null);
        });
    }

    protected selectNode(node: RelationshipEntityReference): void {
        if (node.entityType === "CONCEPT") {
            if (node.id === this.conceptId()) {
                this.selectedNode.set(null);
                return;
            }
            this.graphConceptId.set(node.id);
        }
        this.selectedNode.set(node);
    }

    protected openArchive(
        node: RelationshipEntityReference,
        newTab = false,
    ): void {
        if (node.entityType !== "ARCHIVE") return;
        const url = this.router.createUrlTree(["/archive", node.id]);
        if (newTab) {
            const href = this.location.prepareExternalUrl(
                this.router.serializeUrl(url),
            );
            window.open(href, "_blank", "noopener,noreferrer");
        } else {
            void this.router.navigateByUrl(url);
        }
    }

    protected onCreateConcept(): void {
        this.dialogService.open(CreateConceptDialogComponent, {
            header: "新增 Concept",
            width: "40rem",
            modal: true,
        });
    }
}
