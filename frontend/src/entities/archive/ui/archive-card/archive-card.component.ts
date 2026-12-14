import { Component } from "@angular/core";

import { OverlayPanelDirective } from "#app/shared/ui/overlay-panel";
import { ArchiveItemInteractionDirective } from "../archive-item-interaction/archive-item-interaction.directive";
import { ArchiveItemView } from "../archive-preview/archive-item-view";
import { ArchivePreviewComponent } from "../archive-preview/archive-preview.component";

@Component({
    selector: "entity-archive-card",
    imports: [
        ArchivePreviewComponent,
        OverlayPanelDirective,
        ArchiveItemInteractionDirective,
    ],
    templateUrl: "./archive-card.component.html",
    styleUrl: "./archive-card.component.scss",
})
export class ArchiveCardComponent extends ArchiveItemView {}
