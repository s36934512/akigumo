import { Component, inject } from "@angular/core";
import { ConceptSetEditorStore } from "../../model/concept-set-editor.store";

@Component({
    selector: "concept-change-preview",
    templateUrl: "./concept-change-preview.component.html",
    host: { class: "block overflow-auto min-h-0 flex-1 py-3" },
})
export class ConceptChangePreviewComponent {
    readonly store = inject(ConceptSetEditorStore);
}
