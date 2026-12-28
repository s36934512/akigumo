import { Component, computed, input, output } from "@angular/core";
import { RouterLink, RouterLinkActive } from "@angular/router";
import { ButtonModule } from "@openng/optimus-ui/button";
import { MenuModule } from "@openng/optimus-ui/menu";
import { TooltipModule } from "@openng/optimus-ui/tooltip";

export type NavigationSidebarMode = "overlay" | "pinned" | "hidden" | "rail";

interface NavigationItem {
    label: string;
    routerLink: string;
    icon: string;
}

@Component({
    selector: "app-shell-navigation-sidebar",
    standalone: true,
    imports: [
        RouterLink,
        RouterLinkActive,
        ButtonModule,
        TooltipModule,
        MenuModule,
    ],
    templateUrl: "./navigation-sidebar.component.html",
})
export class NavigationSidebarComponent {
    readonly mode = input.required<NavigationSidebarMode>();

    readonly modeChange = output<NavigationSidebarMode>();

    readonly isExpanded = computed(
        () => this.mode() === "overlay" || this.mode() === "pinned",
    );

    protected readonly isPinned = computed(
        () => this.mode() === "pinned" || this.mode() === "rail",
    );

    readonly navigationItems: NavigationItem[] = [
        { label: "全部漫畫", routerLink: "/explorer", icon: "pi pi-th-large" },
        { label: "探索 Discover", routerLink: "/discover", icon: "pi pi-compass" },
        { label: "活動 Activity", routerLink: "/activity", icon: "pi pi-history" },
        { label: "標籤管理", routerLink: "/ontology", icon: "pi pi-tags" },
        { label: "垃圾桶", routerLink: "/trash", icon: "pi pi-trash" },
        { label: "統計", routerLink: "/statistics", icon: "pi pi-chart-bar" },
    ];

    toggleExpanded(): void {
        const transitions: Record<
            NavigationSidebarMode,
            NavigationSidebarMode
        > = {
            overlay: "hidden",
            pinned: "rail",
            hidden: "overlay",
            rail: "pinned",
        };

        this.modeChange.emit(transitions[this.mode()]);
    }

    togglePinned(): void {
        const transitions: Record<
            NavigationSidebarMode,
            NavigationSidebarMode
        > = {
            overlay: "pinned",
            pinned: "overlay",
            hidden: "rail",
            rail: "hidden",
        };

        this.modeChange.emit(transitions[this.mode()]);
    }
}
