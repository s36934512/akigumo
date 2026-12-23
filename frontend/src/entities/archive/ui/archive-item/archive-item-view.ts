import { computed, Directive, input, output } from "@angular/core";

import type { ArchiveScope } from "../../api/archive.api";
import type { ArchiveListItem } from "../../model/archive.schema";
import { getArchiveIconPath } from "./archive-icon";
import { injectArchivePreviewModel } from "./archive-preview.model";

@Directive({
    host: {
        class: "relative",
        "(click)": "archiveClick.emit(archive().id)",
        "(dblclick)": "archiveDoubleClick.emit(archive().id)",
        "(auxclick)": "onAuxClick($event)",
    },
})
export abstract class ArchiveItemView {
    readonly item = input.required<ArchiveListItem>();
    readonly scope = input<ArchiveScope>();
    readonly selected = input(false);
    readonly overlayDisabled = input(false);

    readonly archiveClick = output<string>();
    readonly archiveDoubleClick = output<string>();
    readonly archiveMiddleClick = output<string>();

    protected readonly archive = computed(() => this.item().archive);
    protected readonly iconPath = computed(() =>
        getArchiveIconPath(this.archive().type, this.item().currentFileFormat),
    );
    protected readonly preview = injectArchivePreviewModel(
        this.item,
        this.scope,
    );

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
