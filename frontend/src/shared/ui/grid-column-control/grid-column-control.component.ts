import { Component, input, output } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";

@Component({
    selector: "shared-grid-column-control",
    imports: [ButtonModule],
    templateUrl: "./grid-column-control.component.html",
})
export class GridColumnControlComponent {
    readonly columnCount = input.required<number>();
    readonly canDecrease = input.required<boolean>();
    readonly canIncrease = input.required<boolean>();

    readonly decrease = output<void>();
    readonly increase = output<void>();
}
