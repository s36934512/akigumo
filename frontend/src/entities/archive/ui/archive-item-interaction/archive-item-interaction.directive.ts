import { Directive, output } from "@angular/core";

@Directive({
    selector: "[archiveItemInteraction]",
    standalone: true,
    host: {
        "(click)": "onClick($event)",
        "(dblclick)": "onDoubleClick($event)",
        "(auxclick)": "onAuxClick($event)",
    },
})
export class ArchiveItemInteractionDirective {
    readonly itemClick = output<MouseEvent>();
    readonly itemDoubleClick = output<MouseEvent>();
    readonly itemMiddleClick = output<MouseEvent>();

    protected onClick(event: MouseEvent): void {
        this.itemClick.emit(event);
    }

    protected onDoubleClick(event: MouseEvent): void {
        this.itemDoubleClick.emit(event);
    }

    protected onAuxClick(event: MouseEvent): void {
        if (event.button === 1) {
            this.itemMiddleClick.emit(event);
        }
    }
}
