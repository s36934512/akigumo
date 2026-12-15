import { JsonPipe } from "@angular/common";
import { Component, computed, effect, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { ActivatedRoute } from "@angular/router";
import { MessageService } from "@openng/optimus-ui/api";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { injectInfiniteQuery, injectQuery } from "@tanstack/angular-query";
import type { ElementsDefinition } from "cytoscape";
import { distinctUntilChanged, map } from "rxjs";
import {
    ConceptQuery,
    ConceptSchema,
    createConceptSearch,
    type RelationshipEntityReference,
} from "#app/entities/concept";
import { DeleteConceptDialogComponent } from "#app/features/delete-concept";
import { CreateConceptDialogComponent } from "#app/features/create-concept";
import { EditConceptDialogComponent } from "#app/features/edit-concept";
import { ViewConceptArchiveComponent } from "#app/features/view-concept-archive";

import { SelectionStore } from "#app/shared/model/selection-store";
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail";
import { ConceptExplorerComponent } from "#app/widgets/concept-explorer";

import {
    mapResolverToElements,
    toRelationshipElements,
} from "../model/relationship.adapter";

@Component({
    selector: "page-concept",
    standalone: true,
    imports: [
        JsonPipe,
        ViewConceptArchiveComponent,
        ConceptExplorerComponent,
        ArchiveDetailPanelComponent,
    ],
    templateUrl: "./concept.component.html",
    providers: [SelectionStore, DialogService, MessageService],
})
export class ConceptPageComponent {
    private readonly dialogService = inject(DialogService);
    private readonly conceptQuery = inject(ConceptQuery);

    protected readonly selectionStore = inject(SelectionStore);
    protected readonly selectedArchiveId = signal<string | null>(null);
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
    protected readonly conceptId = computed(
        () => this.selectionStore.singleSelectedId() ?? "",
    );
    protected readonly relationshipGraphQuery = injectQuery(() => ({
        ...this.conceptQuery.relationship(this.conceptId()),
        enabled: !!this.conceptId(),
    }));
    protected readonly selectedConcept = computed(() => {
        const id = this.conceptId();
        if (!id) return null;
        const detail = this.relationshipGraphQuery
            .data()
            ?.conceptList.find((item) => item.id === id);
        const result = ConceptSchema.safeParse(detail);
        const concept = result.success
            ? result.data
            : this.conceptList().find((item) => item.id === id);
        return concept && !concept.deletedAt ? concept : null;
    });
    protected readonly rootQuery = injectInfiniteQuery(() => ({
        ...this.conceptQuery.root(),
        enabled: this.viewMode() === "graph" && !this.conceptId(),
    }));
    protected readonly neighborsQuery = injectInfiniteQuery(() => ({
        ...this.conceptQuery.neighbors(this.conceptId()),
        enabled: this.viewMode() === "graph" && !!this.conceptId(),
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

    constructor() {
        effect(() => {
            const id = this.conceptId();
            const detail = this.relationshipGraphQuery
                .data()
                ?.conceptList.find((item) => item.id === id);
            if (detail?.["deletedAt"]) this.clearSelection();
        });
        inject(ActivatedRoute)
            .queryParamMap.pipe(
                map((params) => params.get("conceptId")),
                distinctUntilChanged(),
                takeUntilDestroyed(),
            )
            .subscribe((id) => {
                this.clearSelection();
                if (id) this.selectionStore.setSelected([id]);
            });
    }
    protected readonly selectedNode =
        computed<RelationshipEntityReference | null>(() => {
            const archiveId = this.selectedArchiveId();
            if (archiveId) {
                return {
                    entityType: "ARCHIVE",
                    id: archiveId,
                };
            }
            const conceptId = this.selectionStore.singleSelectedId();
            if (conceptId) {
                return {
                    entityType: "CONCEPT",
                    id: conceptId,
                };
            }
            return null;
        });
    protected readonly relationshipGraphElements = computed<ElementsDefinition>(
        () => {
            const response = this.relationshipGraphQuery.data();
            if (!response) {
                return {
                    nodes: [],
                    edges: [],
                };
            }
            return toRelationshipElements(response);
        },
    );
    protected onSearchChange(value: string): void {
        this.searchTerm.set(value);
    }
    protected clearSelection(): void {
        this.selectionStore.clearSelection();
        this.selectedArchiveId.set(null);
    }
    protected onConceptToggle(conceptId: string): void {
        this.selectedArchiveId.set(null);
        if (this.selectionStore.singleSelectedId() === conceptId) {
            this.selectionStore.clearSelection();
            return;
        }
        this.selectionStore.setSelected([conceptId]);
    }
    protected onNodeSelect(selection: RelationshipEntityReference): void {
        if (selection.entityType === "CONCEPT") {
            this.onConceptToggle(selection.id);
            return;
        }
        this.selectionStore.clearSelection();
        this.selectedArchiveId.set(selection.id);
    }
    protected onEditConcept(): void {
        const concept = this.selectedConcept();
        if (!concept) return;
        this.dialogService.open(EditConceptDialogComponent, {
            header: "編輯 Concept",
            width: "40rem",
            modal: true,
            inputValues: {
                concept,
            },
        });
    }
    protected onCreateConcept(): void {
        this.dialogService.open(CreateConceptDialogComponent, {
            header: "新增 Concept",
            width: "40rem",
            modal: true,
        });
    }
    protected onDeleteConcept(): void {
        const concept = this.selectedConcept();
        if (!concept) return;
        this.dialogService.open(DeleteConceptDialogComponent, {
            header: "刪除 Concept",
            width: "40rem",
            modal: true,
            inputValues: {
                conceptIdList: [concept.id],
            },
        });
    }
}
