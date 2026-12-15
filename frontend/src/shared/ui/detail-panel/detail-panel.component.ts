import { NgTemplateOutlet } from "@angular/common";
import { Component, model, output } from "@angular/core";
import { DrawerModule } from "@openng/optimus-ui/drawer";

export type DetailPanelMode = "inline" | "overlay";

@Component({
    selector: "shared-detail-panel",
    imports: [DrawerModule, NgTemplateOutlet],
    templateUrl: "./detail-panel.component.html",
    host: { class: "contents" },
})
export class DetailPanelComponent {
    readonly mode = model.required<DetailPanelMode>();
    readonly closed = output<void>();
}
