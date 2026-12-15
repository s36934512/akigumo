import { Component, input, model, output } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { IconFieldModule } from "@openng/optimus-ui/iconfield";
import { InputIconModule } from "@openng/optimus-ui/inputicon";
import { InputTextModule } from "@openng/optimus-ui/inputtext";

import type { ArchiveType } from "#app/entities/archive";
import { GridColumnControlComponent } from "#app/shared/ui/grid-column-control";

import type {
    ArchiveLoadMode,
    ArchiveSortDirection,
    ArchiveSortField,
    ArchiveViewMode,
} from "../../model/archive-collection-toolbar";

@Component({
    selector: "widget-archive-collection-toolbar",
    imports: [
        ButtonModule,
        IconFieldModule,
        InputIconModule,
        InputTextModule,
        GridColumnControlComponent,
    ],
    templateUrl: "./archive-collection-toolbar.component.html",
})
export class ArchiveCollectionToolbarComponent {
    readonly searchQuery = model.required<string>();
    readonly archiveTypeList = model.required<ArchiveType[]>();
    readonly sortField = model.required<ArchiveSortField>();
    readonly sortDirection = model.required<ArchiveSortDirection>();
    readonly viewMode = model.required<ArchiveViewMode>();
    readonly columnCount = model.required<number>();
    readonly loadMode = model.required<ArchiveLoadMode>();
    readonly canReorder = input.required<boolean>();

    readonly enterReorder = output<void>();

    readonly createArchive = output<void>();
    readonly attachArchive = output<void>();

    protected readonly archiveTypeOptionList: {
        value: ArchiveType;
        label: string;
    }[] = [
        { value: "WORK", label: "Work" },
        { value: "SERIES", label: "Series" },
        { value: "COLLECTION", label: "Collection" },
        { value: "FILE_CONTAINER", label: "File Container" },
    ];

    protected toggleSortDirection(): void {
        this.sortDirection.set(this.sortDirection() === "asc" ? "desc" : "asc");
    }

    protected toggleArchiveType(type: ArchiveType): void {
        const currentTypeList = this.archiveTypeList();

        const nextTypeList = currentTypeList.includes(type)
            ? currentTypeList.filter((item) => item !== type)
            : [...currentTypeList, type];

        this.archiveTypeList.set(nextTypeList);
    }
}
