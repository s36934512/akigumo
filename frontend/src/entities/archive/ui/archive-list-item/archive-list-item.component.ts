import { DatePipe } from "@angular/common";
import { Component } from "@angular/core";

import { OverlayPanelDirective } from "#app/shared/ui/overlay-panel";
import { ArchiveItemInteractionDirective } from "../archive-item-interaction/archive-item-interaction.directive";
import { ArchiveItemView } from "../archive-preview/archive-item-view";
import { ArchivePreviewComponent } from "../archive-preview/archive-preview.component";

@Component({
    selector: "entity-archive-list-item",
    imports: [
        ArchivePreviewComponent,
        OverlayPanelDirective,
        DatePipe,
        ArchiveItemInteractionDirective,
    ],
    templateUrl: "./archive-list-item.component.html",
    styleUrl: "./archive-list-item.component.scss",
})
export class ArchiveListItemComponent extends ArchiveItemView {}
