import { Component, input, model, output } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { IconFieldModule } from "@openng/optimus-ui/iconfield";
import { InputIconModule } from "@openng/optimus-ui/inputicon";
import { InputTextModule } from "@openng/optimus-ui/inputtext";

import type { ArchiveSortList, ArchiveType } from "#app/entities/archive";
import { SortArchiveComponent } from "#app/features/sort-archive";
import { GridColumnControlComponent } from "#app/shared/ui/grid-column-control";

import type {
    ArchiveLoadMode,
    ArchiveViewMode,
} from "../../model/archive-collection.types";

@Component({
    selector: "widget-archive-collection-toolbar",
    imports: [
        ButtonModule,
        IconFieldModule,
        InputIconModule,
        InputTextModule,
        GridColumnControlComponent,
        SortArchiveComponent,
    ],
    templateUrl: "./archive-collection-toolbar.component.html",
})
export class ArchiveCollectionToolbarComponent {
    readonly searchQuery = model.required<string>();
    readonly archiveTypeList = model.required<ArchiveType[]>();
    readonly sortList = model.required<ArchiveSortList>();
    readonly viewMode = model.required<ArchiveViewMode>();
    readonly columnCount = model.required<number>();
    readonly loadMode = model.required<ArchiveLoadMode>();
    readonly canAttachChildren = input(true);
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

    protected toggleArchiveType(type: ArchiveType): void {
        const currentTypeList = this.archiveTypeList();

        const nextTypeList = currentTypeList.includes(type)
            ? currentTypeList.filter((item) => item !== type)
            : [...currentTypeList, type];

        this.archiveTypeList.set(nextTypeList);
    }
}
