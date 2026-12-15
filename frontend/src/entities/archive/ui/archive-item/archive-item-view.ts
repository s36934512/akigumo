import { computed, Directive, input, output } from "@angular/core";

import type { ArchiveListItem } from "../../model/archive.schema";
import { getArchiveIconPath } from "./archive-icon";
import { injectArchivePreviewModel } from "./archive-preview.model";

@Directive({
    host: {
        "(click)": "archiveClick.emit(archive().id)",
        "(dblclick)": "archiveDoubleClick.emit(archive().id)",
        "(auxclick)": "onAuxClick($event)",
    },
})
export abstract class ArchiveItemView {
    readonly item = input.required<ArchiveListItem>();
    readonly selected = input(false);
    readonly overlayDisabled = input(false);

    readonly archiveClick = output<string>();
    readonly archiveDoubleClick = output<string>();
    readonly archiveMiddleClick = output<string>();

    protected readonly archive = computed(() => this.item().archive);
    protected readonly iconPath = computed(() => getArchiveIconPath(this.archive().type));
    protected readonly preview = injectArchivePreviewModel(this.item);

    protected onAuxClick(event: MouseEvent): void {
        if (event.button === 1) {
            this.archiveMiddleClick.emit(this.archive().id);
        }
    }

    protected onPreviewWheel(event: WheelEvent): void {
        if (!event.deltaY || !this.preview.canNavigate()) return;

        event.preventDefault();
        void this.preview.movePreview(event.deltaY > 0 ? 1 : -1);
    }
}
