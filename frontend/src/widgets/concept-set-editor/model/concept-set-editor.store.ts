import { computed, inject, Injectable, signal } from "@angular/core";
import { SelectionStore } from "#app/shared/model/selection-store";
import {
    applyAssociationChanges,
    calculateAssociationDiff,
    calculateIntersections,
    getRegionTarget,
    planAssociationChanges,
    summarizeChanges,
} from "../lib/association";
import type {
    ArchiveDetail,
    AssociationChange,
    AssociationMap,
    AssociationMode,
    ConceptOption,
    EditorView,
    SubmissionState,
} from "./concept-set.types";

const preferenceKey = "akigumo.conceptSet.view";
function readView(): EditorView {
    try {
        return localStorage.getItem(preferenceKey) === "matrix" ? "matrix" : "venn";
    } catch {
        return "venn";
    }
}

@Injectable()
export class ConceptSetEditorStore {
    readonly selection = inject(SelectionStore);
    readonly archiveList = signal<ArchiveDetail[]>([]);
    readonly archiveIdList = computed(() => this.archiveList().map((item) => item.archive.id));
    readonly archiveMap = computed(
        () => new Map(this.archiveList().map((item) => [item.archive.id, item.archive])),
    );
    readonly conceptMap = signal(new Map<string, ConceptOption>());
    readonly conceptIdList = signal<string[]>([]);
    readonly conceptList = computed(() =>
        this.conceptIdList().map((id) => this.conceptMap().get(id)!),
    );
    readonly original = signal<AssociationMap>(new Map());
    readonly draft = signal<AssociationMap>(new Map());
    readonly activeView = signal<EditorView>(readView());
    readonly activeRegion = signal<number | null>(null);
    readonly mode = signal<AssociationMode>("add");
    readonly canUseVenn = computed(() => this.conceptIdList().length <= 3);
    readonly regionList = computed(() =>
        calculateIntersections(this.draft(), this.conceptIdList()),
    );
    readonly changeList = computed(() => calculateAssociationDiff(this.original(), this.draft()));
    readonly summary = computed(() => summarizeChanges(this.changeList()));
    private readonly undoList = signal<AssociationChange[][]>([]);
    private readonly redoList = signal<AssociationChange[][]>([]);
    readonly canUndo = computed(() => !!this.undoList().length);
    readonly canRedo = computed(() => !!this.redoList().length);
    readonly submission = signal<SubmissionState>("idle");
    readonly workflowId = signal<string | null>(null);
    readonly locked = computed(
        () => this.submission() !== "idle" && this.submission() !== "failed",
    );

    initialize(archiveIdList: string[], detailList: ArchiveDetail[]) {
        const detailMap = new Map(detailList.map((item) => [item.archive.id, item]));
        const archiveList = archiveIdList.map((id) => {
            const detail = detailMap.get(id);
            if (!detail || detail.archive.deletedAt) throw new Error("Archive unavailable");
            return detail;
        });
        const original = new Map<string, Set<string>>();
        const conceptMap = new Map<string, ConceptOption>();
        for (const detail of archiveList) {
            const memberSet = new Set<string>();
            for (const { concept, type } of detail.conceptList) {
                if (type !== null || concept.deletedAt) continue;
                conceptMap.set(concept.id, concept);
                memberSet.add(concept.id);
            }
            original.set(detail.archive.id, memberSet);
        }
        this.archiveList.set(archiveList);
        this.conceptMap.set(conceptMap);
        this.original.set(original);
        this.draft.set(original);
    }

    setView(view: EditorView) {
        if (view === "venn" && !this.canUseVenn()) return;
        this.activeView.set(view);
        try {
            localStorage.setItem(preferenceKey, view);
        } catch {
            /* Session-only preference. */
        }
    }

    addConcept(concept: ConceptOption) {
        if (this.locked() || this.conceptIdList().includes(concept.id)) return;
        this.conceptMap.update((map) => new Map(map).set(concept.id, concept));
        this.conceptIdList.update((list) => [...list, concept.id]);
        this.activeRegion.set(null);
        if (!this.canUseVenn()) this.activeView.set("matrix");
    }

    removeConcept(id: string) {
        if (this.locked()) return;
        this.conceptIdList.update((list) => list.filter((key) => key !== id));
        this.activeRegion.set(null);
    }

    setMembership(archiveIdList: string[], id: string, included: boolean) {
        if (!this.conceptIdList().includes(id)) return;
        this.recordChanges(
            planAssociationChanges(this.draft(), archiveIdList, new Map([[id, included]])),
        );
    }

    applyRegion(archiveIdList: string[], mask: number) {
        if (!this.regionList()[mask]) return;
        const targetMap = getRegionTarget(this.conceptIdList(), mask, this.mode());
        this.recordChanges(planAssociationChanges(this.draft(), archiveIdList, targetMap));
    }

    revertConcept(id: string) {
        const changeList = this.changeList().flatMap((change) => {
            const added = change.addConceptIdList.includes(id);
            const removed = change.removeConceptIdList.includes(id);
            return added || removed
                ? [
                      {
                          archiveId: change.archiveId,
                          addConceptIdList: removed ? [id] : [],
                          removeConceptIdList: added ? [id] : [],
                      },
                  ]
                : [];
        });
        this.recordChanges(changeList);
    }

    private recordChanges(changeList: AssociationChange[]) {
        if (!changeList.length || this.locked()) return;
        this.draft.update((map) => applyAssociationChanges(map, changeList));
        this.undoList.update((list) => [...list, changeList]);
        this.redoList.set([]);
    }

    undo() {
        this.moveHistory(true);
    }
    redo() {
        this.moveHistory(false);
    }
    private moveHistory(reverse: boolean) {
        const source = reverse ? this.undoList : this.redoList;
        const target = reverse ? this.redoList : this.undoList;
        const changeList = source().at(-1);
        if (!changeList || this.locked()) return;
        this.draft.update((map) => applyAssociationChanges(map, changeList, reverse));
        source.update((list) => list.slice(0, -1));
        target.update((list) => [...list, changeList]);
    }

    reset() {
        if (this.locked()) return;
        this.draft.set(this.original());
        this.undoList.set([]);
        this.redoList.set([]);
        this.submission.set("idle");
    }
}
