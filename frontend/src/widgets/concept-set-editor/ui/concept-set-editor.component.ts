import { Component, computed, inject, input, signal, type OnInit } from "@angular/core";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { QueryClient } from "@tanstack/angular-query";

import { injectInteraction } from "#app/shared/model/interaction";
import { ArchiveQuery } from "#app/entities/archive";
import { SelectArchiveConceptComponent } from "#app/features/add-archive-concept";
import { injectEditArchiveConceptMutation } from "#app/features/edit-archive-concept";
import { SelectionStore } from "#app/shared/model/selection-store";
import { OverlayCoordinatorService } from "#app/shared/ui/overlay-panel";
import { ConceptSetEditorStore } from "../model/concept-set-editor.store";
import { ConceptMatrixViewComponent } from "./concept-matrix-view/concept-matrix-view.component";
import { ConceptVennViewComponent } from "./concept-venn-view/concept-venn-view.component";
import { ConceptChangePreviewComponent } from "./concept-change-preview/concept-change-preview.component";

@Component({
    selector: "widget-concept-set-editor",
    imports: [
        ConceptMatrixViewComponent,
        ConceptVennViewComponent,
        ConceptChangePreviewComponent,
        SelectArchiveConceptComponent,
    ],
    providers: [SelectionStore, ConceptSetEditorStore, OverlayCoordinatorService],
    templateUrl: "./concept-set-editor.component.html",
    styleUrl: "./concept-set-editor.component.scss",
})
export class ConceptSetEditorComponent implements OnInit {
    readonly archiveIdList = input.required<string[]>();
    readonly store = inject(ConceptSetEditorStore);
    private readonly queryClient = inject(QueryClient);
    private readonly archiveQuery = inject(ArchiveQuery);
    private readonly dialog = inject(DynamicDialogRef);
    private readonly mutation = injectEditArchiveConceptMutation();
    readonly loadState = signal<"loading" | "ready" | "error">("loading");
    readonly showPicker = signal(true);
    readonly preview = signal(false);
    readonly availableList = computed(() => {
        const activeSet = new Set(this.store.conceptIdList());
        return [...this.store.conceptMap().values()].filter((item) => !activeSet.has(item.id));
    });
    readonly hiddenCount = computed(
        () =>
            [...this.store.summary().conceptMap.keys()].filter(
                (id) => !this.store.conceptIdList().includes(id),
            ).length,
    );
    readonly busy = computed(
        () => this.store.submission() === "sending" || this.store.submission() === "pending",
    );
    ngOnInit() {
        void this.loadArchiveList();
    }
    async loadArchiveList() {
        this.loadState.set("loading");
        try {
            const idList = this.archiveIdList();
            const detailList = await this.queryClient.fetchQuery(
                this.archiveQuery.detailBatch(idList),
            );
            this.store.initialize(idList, detailList);
            this.loadState.set("ready");
        } catch {
            this.loadState.set("error");
        }
    }
    async applyChanges() {
        const store = this.store;
        const changeList = store.changeList();
        if (
            !this.preview() ||
            !changeList.length ||
            this.busy() ||
            store.submission() === "success"
        )
            return;
        store.submission.set("sending");
        try {
            const success = await this.mutation.mutateAsync({
                changeList,
                workflowId: store.workflowId(),
                accepted: (id) => {
                    store.workflowId.set(id);
                    store.submission.set("pending");
                },
            });
            if (success) {
                store.submission.set("success");
                this.dialog.close({ submitted: true });
            } else {
                store.workflowId.set(null);
                store.submission.set("failed");
            }
        } catch {
            store.submission.set(store.workflowId() ? "unknown" : "failed");
        }
    }
    constructor() {
        injectInteraction({
            kind: "modal",
            handlers: { CANCEL_CURRENT_ACTION: () => this.cancel() },
            dirty: () => this.busy() || (!!this.store.changeList().length && this.store.submission() !== "success"),
            canLeave: () => this.cancel(),
        });
    }
    cancel() {
        if (this.busy()) return false;
        if (
            this.store.changeList().length &&
            !window.confirm(
                this.store.workflowId()
                    ? "工作可能仍在執行，關閉不會取消提交。確定關閉並捨棄本機草稿？"
                    : "確定捨棄未儲存的關聯變更？",
            )
        )
            return false;
        this.dialog.close();
        return true;
    }
}
