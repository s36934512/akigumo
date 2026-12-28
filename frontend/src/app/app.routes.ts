import { inject } from "@angular/core";
import type { Routes } from "@angular/router";

import { InteractionService } from "#app/shared/model/interaction";
import { AppShellComponent } from "./layouts/app-shell/app-shell.component";

export const routes: Routes = [
    {
        path: "",
        component: AppShellComponent,
        canActivateChild: [() => inject(InteractionService).canLeave()],
        children: [
            {
                path: "explorer",
                loadComponent: () =>
                    import("#app/pages/explorer").then((page) => page.ExplorerPageComponent),
            },
            {
                path: "discover",
                loadComponent: () =>
                    import("#app/pages/discover").then((page) => page.DiscoverPageComponent),
            },
            {
                path: "activity",
                loadComponent: () =>
                    import("#app/pages/activity").then((page) => page.ActivityPageComponent),
            },
            {
                path: "ontology",
                loadComponent: () =>
                    import("#app/pages/concept").then((page) => page.ConceptPageComponent),
            },
            {
                path: "archive/:archiveId",
                loadComponent: () =>
                    import("#app/pages/archive-detail").then(
                        (page) => page.ArchiveDetailPageComponent,
                    ),
            },
            {
                path: "trash",
                loadComponent: () =>
                    import("#app/pages/archive-trash").then(
                        (page) => page.ArchiveTrashPageComponent,
                    ),
            },
            {
                path: "statistics",
                loadComponent: () =>
                    import("#app/pages/statistics").then((page) => page.StatisticsPageComponent),
            },
            {
                path: "",
                pathMatch: "full",
                redirectTo: "explorer",
            },
        ],
    },
];
