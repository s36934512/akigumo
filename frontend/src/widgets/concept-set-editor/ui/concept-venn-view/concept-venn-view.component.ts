import { CancellableDragDirective } from "#app/shared/ui/cancellable-drag";
import { CdkDrag, type CdkDragEnd } from "@angular/cdk/drag-drop";
import {
    Component,
    computed,
    type ElementRef,
    inject,
    linkedSignal,
    signal,
    viewChild,
} from "@angular/core";
import { ArchiveCardComponent } from "#app/entities/archive";
import { ConceptSetEditorStore } from "../../model/concept-set-editor.store";

const layoutList = [
    {
        centerList: [[210, 180]],
        labelList: [
            [47, 335],
            [210, 180],
        ],
    },
    {
        centerList: [
            [150, 180],
            [270, 180],
        ],
        labelList: [
            [47, 335],
            [98, 180],
            [322, 180],
            [210, 180],
        ],
    },
    {
        centerList: [
            [150, 125],
            [270, 125],
            [210, 229],
        ],
        labelList: [
            [47, 335],
            [94, 94],
            [326, 94],
            [210, 74],
            [210, 291],
            [136, 208],
            [284, 208],
            [210, 159],
        ],
    },
];
const colorList = ["#38bdf8", "#fbbf24", "#c084fc"];
let nextDiagramId = 0;
@Component({
    selector: "concept-venn-view",
    imports: [CancellableDragDirective, ArchiveCardComponent, CdkDrag],
    templateUrl: "./concept-venn-view.component.html",
    styleUrl: "./concept-venn-view.component.scss",
})
export class ConceptVennViewComponent {
    readonly store = inject(ConceptSetEditorStore);
    readonly selection = this.store.selection;
    readonly dragIdList = signal<string[]>([]);
    readonly hoverMask = signal<number | null>(null);
    private readonly diagram = viewChild.required<ElementRef<SVGSVGElement>>("diagram");
    private readonly prefix = "venn-" + nextDiagramId++ + "-";
    readonly circleList = computed(() =>
        this.store.conceptList().map((concept, index, list) => {
            const [x, y] = layoutList[list.length - 1].centerList[index];
            const path = "M" + (x - 114) + " " + y + " a114 114 0 1 0 228 0 a114 114 0 1 0 -228 0";
            return {
                ...concept,
                x,
                y,
                path,
                color: colorList[index],
                key: this.prefix + index,
                letter: "ABC"[index],
            };
        }),
    );
    readonly zoneList = computed(() => {
        const circleList = this.circleList();
        return this.store.regionList().map((memberSet, mask) => {
            const [x, y] = layoutList[circleList.length - 1].labelList[mask];
            const includedList = circleList.filter((_, index) => mask & (1 << index));
            const clipList = circleList.map(
                ({ key }, index) => "url(#" + key + (mask & (1 << index) ? "in" : "out") + ")",
            );
            return {
                x,
                y,
                mask,
                clipList,
                count: memberSet.size,
                label: includedList.map((item) => item.letter).join("∩") || "集合外",
                name: includedList.map((item) => item.name).join(" ∩ ") || "參與集合外",
            };
        });
    });
    readonly visibleList = computed(() => {
        const mask = this.store.activeRegion();
        if (mask === null) return this.store.archiveList();
        const region = this.store.regionList()[mask];
        return this.store.archiveList().filter((item) => region.has(item.archive.id));
    });

    readonly displayCount = linkedSignal({
        source: this.store.activeRegion,
        computation: () => 48,
    });
    readonly cardList = computed(() => this.visibleList().slice(0, this.displayCount()));
    loadMore() {
        this.displayCount.update((count) => count + 48);
    }
    startDrag(id: string) {
        this.dragIdList.set(this.selection.isSelected(id) ? this.selection.selectedIdList() : [id]);
    }
    highlightTarget(point: { x: number; y: number }) {
        const svg = this.diagram().nativeElement;
        const matrix = svg.getScreenCTM();
        if (!matrix) return;
        const { x, y } = new DOMPoint(point.x, point.y).matrixTransform(matrix.inverse());
        if (x < 0 || x > 420 || y < 0 || y > 370) return this.hoverMask.set(null);
        const mask = this.circleList().reduce(
            (value, circle, i) =>
                Math.hypot(x - circle.x, y - circle.y) <= 114 ? value | (1 << i) : value,
            0,
        );
        this.hoverMask.set(mask);
    }
    endDrag(event: CdkDragEnd) {
        this.highlightTarget(event.dropPoint);
        const mask = this.hoverMask();
        event.source.reset();
        if (mask !== null && event.event.type !== "touchcancel" && event.event.type !== "dragcancel")
            this.store.applyRegion(this.dragIdList(), mask);
        this.dragIdList.set([]);
        this.hoverMask.set(null);
    }
}
