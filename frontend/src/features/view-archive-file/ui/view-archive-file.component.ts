import type { ActivitySource, ViewingPosition } from "#app/entities/activity";
import { Component, computed, input } from "@angular/core";

import {
    type ArchiveFileFormat,
    getArchiveDownloadUrl,
    getArchiveRawUrl,
    MediaViewerComponent,
} from "#app/entities/archive";

@Component({
    selector: "feature-view-archive-file",
    imports: [MediaViewerComponent],
    templateUrl: "./view-archive-file.component.html",
    styleUrl: "./view-archive-file.component.scss",
    host: { class: "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" },
})
export class ViewArchiveFileComponent {
    readonly archiveId = input<string>();
    readonly source = input<ActivitySource>();
    readonly saved = input<ViewingPosition>();
    readonly lastFile = input(false);
    readonly fileId = input.required<string | null>();
    readonly format = input<ArchiveFileFormat>();
    readonly name = input.required<string>();

    protected readonly fileUrl = computed(() => getArchiveRawUrl(this.fileId()));
    protected readonly downloadUrl = computed(() => {
        const id = this.fileId();
        return id ? getArchiveDownloadUrl(id) : null;
    });
}
