import type { ActivitySource } from "#app/entities/activity";
import { computed, Directive, input, output, viewChild, inject, DestroyRef } from "@angular/core";

import { OverlayPanelDirective } from "#app/shared/ui/overlay-panel";
import { InteractionService } from "#app/shared/model/interaction";
import type { ArchiveScope } from "../../api/archive.api";
import { getArchiveIconPath } from "./archive-icon";
import { type ArchiveDisplayItem, injectArchivePreviewModel } from "./archive-preview.model";

@Directive({
    host: {
        class: "relative",
        "(click)": "archiveClick.emit(archive().id)",
        "(dblclick)": "archiveDoubleClick.emit(archive().id)",
        "(auxclick)": "onAuxClick($event)",
    },
})
export abstract class ArchiveItemView {
    readonly source = input<ActivitySource>("EXPLORER");
    readonly item = input.required<ArchiveDisplayItem>();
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
    protected readonly preview = injectArchivePreviewModel(this.item, this.scope);

    private readonly panel = viewChild.required(OverlayPanelDirective);
    private readonly interaction = inject(InteractionService);
    private releasePreview?: () => void;

    constructor() {
        inject(DestroyRef).onDestroy(() => this.releasePreview?.());
    }

    showPreview() {
        return this.panel().show();
    }

    protected openPreview() {
        this.preview.open();
        const close = () => this.panel().dismiss();
        const move = (direction: -1 | 1) => {
            if (!this.preview.canNavigate()) return false;
            void this.preview.movePreview(direction);
            return true;
        };
        this.releasePreview = this.interaction.register({
            kind: "preview",
            handlers: {
                CANCEL_CURRENT_ACTION: close,
                TOGGLE_PREVIEW: close,
                PREVIOUS_FILE: () => move(-1),
                NEXT_FILE: () => move(1),
            },
        });
    }

    protected closePreview() {
        this.releasePreview?.();
        this.releasePreview = undefined;
        this.preview.close();
    }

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
