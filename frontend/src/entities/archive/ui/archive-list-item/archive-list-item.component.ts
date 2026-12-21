import { DatePipe } from "@angular/common";
import { Component, viewChild } from "@angular/core";

import { OverflowTextDirective } from "#app/shared/ui/overflow-text";
import { OverlayPanelDirective } from "#app/shared/ui/overlay-panel";
import { ArchiveItemView } from "../archive-item/archive-item-view";
import { ArchivePreviewComponent } from "../archive-preview/archive-preview.component";

@Component({
    selector: "entity-archive-list-item",
    imports: [OverflowTextDirective, ArchivePreviewComponent, OverlayPanelDirective, DatePipe],
    templateUrl: "./archive-list-item.component.html",
    styleUrl: "./archive-list-item.component.scss",
})
export class ArchiveListItemComponent extends ArchiveItemView {
    protected readonly nameText = viewChild(OverflowTextDirective);
}
