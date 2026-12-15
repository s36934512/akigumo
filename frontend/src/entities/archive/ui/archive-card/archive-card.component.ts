import { Component } from "@angular/core";

import { OverlayPanelDirective } from "#app/shared/ui/overlay-panel";
import { ArchiveItemView } from "../archive-item/archive-item-view";
import { ArchivePreviewComponent } from "../archive-preview/archive-preview.component";

@Component({
    selector: "entity-archive-card",
    imports: [ArchivePreviewComponent, OverlayPanelDirective],
    templateUrl: "./archive-card.component.html",
    styleUrl: "./archive-card.component.scss",
})
export class ArchiveCardComponent extends ArchiveItemView {}
