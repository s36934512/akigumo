import { Component, computed, inject, linkedSignal, signal } from "@angular/core";
import { ArchiveCardComponent } from "#app/entities/archive";
import { ConceptSetEditorStore } from "../../model/concept-set-editor.store";

@Component({
    selector: "concept-matrix-view",
    imports: [ArchiveCardComponent],
    templateUrl: "./concept-matrix-view.component.html",
    styleUrl: "./concept-matrix-view.component.scss",
})
export class ConceptMatrixViewComponent {
    readonly store = inject(ConceptSetEditorStore);
    readonly selection = this.store.selection;
    readonly all = signal(false);
    readonly filterId = linkedSignal({
        source: this.store.conceptIdList,
        computation: (idList, previous): string =>
            previous && idList.includes(previous.value) ? previous.value : "",
    });
    readonly filterState = signal("all");
    readonly scopeList = computed(() =>
        this.all() ? this.store.archiveIdList() : this.selection.selectedIdList(),
    );
    readonly countScopeList = computed(() =>
        this.scopeList().length ? this.scopeList() : this.store.archiveIdList(),
    );
    readonly columnList = computed(() => {
        const scopeList = this.countScopeList();
        const countMap = new Map<string, number>();
        for (const id of scopeList) {
            for (const conceptId of this.store.draft().get(id) ?? [])
                countMap.set(conceptId, (countMap.get(conceptId) ?? 0) + 1);
        }
        return this.store.conceptList().map((concept) => {
            const count = countMap.get(concept.id) ?? 0;
            const checked = count > 0 && count === scopeList.length;
            return { ...concept, checked, partial: count > 0 && !checked, count };
        });
    });
    readonly filteredList = computed(() => {
        const state = this.filterState();
        if (state === "all") return this.store.archiveList();
        const idList = this.filterId() ? [this.filterId()] : this.store.conceptIdList();
        return this.store.archiveList().filter(({ archive }) => {
            const memberSet = this.store.draft().get(archive.id)!;
            const previous = this.store.original().get(archive.id)!;
            if (state === "changed")
                return idList.some((id) => memberSet.has(id) !== previous.has(id));
            return idList.some((id) => memberSet.has(id)) === (state === "included");
        });
    });

    // Keep a single native table for both sticky axes, with spacer rows outside the viewport.
    readonly rowHeight = 84;
    readonly firstRow = signal(0);
    readonly windowSize = signal(30);
    readonly windowRange = computed(() => {
        const count = this.filteredList().length;
        const start = Math.min(this.firstRow(), Math.max(0, count - this.windowSize()));
        const end = Math.min(count, start + this.windowSize());
        return {
            start,
            top: start * this.rowHeight,
            bottom: (count - end) * this.rowHeight,
            list: this.filteredList().slice(start, end),
        };
    });
    updateWindow(viewport: HTMLElement) {
        this.firstRow.set(Math.max(0, Math.floor(viewport.scrollTop / this.rowHeight) - 6));
        this.windowSize.set(Math.ceil(viewport.clientHeight / this.rowHeight) + 14);
    }
}
