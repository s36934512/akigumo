import { Component, input, output } from "@angular/core";

import { GridColumnControlComponent } from "#app/shared/ui/grid-column-control";

@Component({
    selector: "widget-archive-trash-toolbar",
    standalone: true,
    imports: [GridColumnControlComponent],
    templateUrl: "./archive-trash-toolbar.component.html",
})
export class ArchiveTrashToolbarComponent {
    readonly columnCount = input.required<number>();
    readonly canDecreaseColumnCount = input.required<boolean>();
    readonly canIncreaseColumnCount = input.required<boolean>();

    readonly decreaseColumnCount = output<void>();
    readonly increaseColumnCount = output<void>();
}
