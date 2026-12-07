import type { Routes } from "@angular/router";

import { ArchiveDetailPageComponent } from "#app/pages/archive-detail";
import { ArchiveTrashPageComponent } from "#app/pages/archive-trash";
import { ConceptPageComponent } from "#app/pages/concept";
import { ExplorerPageComponent } from "#app/pages/explorer";
import { StatisticsPageComponent } from "#app/pages/statistics/ui/statistics.component";

import { AppShellComponent } from "./layouts/app-shell/app-shell.component";

export const routes: Routes = [
    {
        path: "",
        component: AppShellComponent,
        children: [
            {
                path: "explorer",
                component: ExplorerPageComponent,
            },
            {
                path: "ontology",
                component: ConceptPageComponent,
            },
            {
                path: "archive/:archiveId",
                component: ArchiveDetailPageComponent,
            },
            {
                path: "trash",
                component: ArchiveTrashPageComponent,
            },
            {
                path: "statistics",
                component: StatisticsPageComponent,
            },
            {
                path: "",
                pathMatch: "full",
                redirectTo: "explorer",
            },
        ],
    },
];
