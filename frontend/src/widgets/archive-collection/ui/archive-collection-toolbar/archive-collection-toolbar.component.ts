import { Component, input, output } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { IconFieldModule } from "@openng/optimus-ui/iconfield";
import { InputIconModule } from "@openng/optimus-ui/inputicon";
import { InputTextModule } from "@openng/optimus-ui/inputtext";

import type { ArchiveType } from "#app/entities/archive/model/archive.schema";
import { ArchiveGridLayoutComponent } from "#app/features/archive-grid-layout";

import type {
    ArchiveLoadMode,
    ArchiveSortDirection,
    ArchiveSortField,
    ArchiveViewMode,
} from "../../model/archive-collection-toolbar";

@Component({
    selector: "widget-archive-collection-toolbar",
    standalone: true,
    imports: [
        ButtonModule,
        IconFieldModule,
        InputIconModule,
        InputTextModule,
        ArchiveGridLayoutComponent,
    ],
    templateUrl: "./archive-collection-toolbar.component.html",
})
export class ArchiveCollectionToolbarComponent {
    // Search
    readonly searchQuery = input("");

    // Archive type filter
    readonly archiveType = input<ArchiveType[]>([]);

    // Sorting
    readonly sortField = input<ArchiveSortField>("position");
    readonly sortDirection = input<ArchiveSortDirection>("asc");

    // View mode
    readonly viewMode = input<ArchiveViewMode>("grid");

    // Grid layout
    readonly columnCount = input.required<number>();
    readonly canDecreaseColumnCount = input.required<boolean>();
    readonly canIncreaseColumnCount = input.required<boolean>();

    // Loading mode
    readonly loadMode = input<ArchiveLoadMode>("pagination");

    // Outputs
    readonly searchQueryChange = output<string>();
    readonly archiveTypeChange = output<ArchiveType[]>();

    readonly sortFieldChange = output<ArchiveSortField>();
    readonly sortDirectionChange = output<ArchiveSortDirection>();

    readonly viewModeChange = output<ArchiveViewMode>();

    readonly decreaseColumnCount = output<void>();
    readonly increaseColumnCount = output<void>();

    readonly loadModeChange = output<ArchiveLoadMode>();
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
        this.sortDirectionChange.emit(
            this.sortDirection() === "asc" ? "desc" : "asc",
        );
    }

    protected toggleArchiveType(type: ArchiveType): void {
        const currentTypeList = this.archiveType();

        const nextTypeList = currentTypeList.includes(type)
            ? currentTypeList.filter((item) => item !== type)
            : [...currentTypeList, type];

        this.archiveTypeChange.emit(nextTypeList);
    }
}
