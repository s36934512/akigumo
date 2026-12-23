import { Component, computed, inject, signal } from "@angular/core";
import { RouterOutlet } from "@angular/router";
import { ButtonModule } from "@openng/optimus-ui/button";
import { TooltipModule } from "@openng/optimus-ui/tooltip";

import { NavigationHistoryService } from "#app/shared/services/navigation-history.service";
import { injectInteraction } from "#app/shared/model/interaction";
import { InteractionSettingsComponent } from "#app/features/interaction-settings";
import { AppHeaderComponent } from "#app/widgets/app-header";
import { SearchOverlayComponent } from "#app/widgets/search-overlay";

import {
    NavigationSidebarComponent,
    type NavigationSidebarMode,
} from "./navigation-sidebar/navigation-sidebar.component";

@Component({
    selector: "app-shell",
    standalone: true,
    imports: [
        RouterOutlet,
        NavigationSidebarComponent,
        ButtonModule,
        TooltipModule,
        AppHeaderComponent,
        InteractionSettingsComponent,
        SearchOverlayComponent,
    ],
    templateUrl: "./app-shell.component.html",
})
export class AppShellComponent {
    readonly sidebarMode = signal<NavigationSidebarMode>("pinned");
    readonly isSearchOpen = signal(false);

    readonly settingsOpen = signal(false);

    constructor() {
        const history = inject(NavigationHistoryService);
        injectInteraction({
            kind: "global",
            handlers: {
                NAVIGATE_BACK: () => history.navigateHistory(-1),
                NAVIGATE_FORWARD: () => history.navigateHistory(1),
                OPEN_SEARCH: () => this.openSearch(),
                SHOW_SHORTCUTS: () => this.settingsOpen.set(true),
            },
        });
        injectInteraction({
            kind: "modal",
            handlers: { CANCEL_CURRENT_ACTION: () => this.closeSearch() },
        }, this.isSearchOpen);
        injectInteraction({
            kind: "modal",
            handlers: { CANCEL_CURRENT_ACTION: () => this.onSidebarModeChange("hidden") },
        }, () => this.sidebarMode() === "overlay");
    }

    readonly showSidebarTrigger = signal(false);

    readonly sidebarWidth = computed(() => {
        switch (this.sidebarMode()) {
            case "overlay":
            case "pinned":
                return "12rem";

            case "rail":
                return "4rem";

            case "hidden":
                return "0";
        }
    });

    protected toggleSidebar(): void {
        this.sidebarMode.update((mode) => {
            switch (mode) {
                case "pinned":
                    return "hidden";

                case "overlay":
                case "rail":
                case "hidden":
                    return "pinned";
            }
        });

        this.showSidebarTrigger.set(false);
    }

    protected openSearch(): void {
        this.isSearchOpen.set(true);
    }

    protected closeSearch(): void {
        this.isSearchOpen.set(false);
    }

    protected onSidebarModeChange(mode: NavigationSidebarMode): void {
        this.sidebarMode.set(mode);
        this.showSidebarTrigger.set(false);
    }

    protected onSidebarTriggerMouseEnter(): void {
        this.showSidebarTrigger.set(true);
    }

    protected onSidebarTriggerMouseLeave(): void {
        this.showSidebarTrigger.set(false);
    }
}
