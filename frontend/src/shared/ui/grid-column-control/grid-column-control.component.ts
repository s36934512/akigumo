import { Component, model } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";

@Component({
    selector: "shared-grid-column-control",
    imports: [ButtonModule],
    templateUrl: "./grid-column-control.component.html",
})
export class GridColumnControlComponent {
    readonly columnCount = model.required<number>();
    protected readonly minCount = 1;
    protected readonly maxCount = 12;

    protected changeColumnCount(delta: number): void {
        this.columnCount.update((count) =>
            Math.max(this.minCount, Math.min(this.maxCount, count + delta)),
        );
    }
}
