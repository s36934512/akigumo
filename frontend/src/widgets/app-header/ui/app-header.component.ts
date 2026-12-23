import { Component, inject, output } from "@angular/core";
import { Button } from "@openng/optimus-ui/button";

import { InteractionStore } from "#app/shared/model/interaction";

@Component({
    selector: "widget-app-header",
    imports: [Button],
    templateUrl: "./app-header.component.html",
})
export class AppHeaderComponent {
    protected readonly interaction = inject(InteractionStore);
    readonly sidebarToggle = output<void>();
    readonly settingsOpen = output<void>();
    readonly searchOpen = output<void>();
}
