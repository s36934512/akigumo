import type { ActivitySource } from "#app/entities/activity";
import { Component, computed, input, output } from "@angular/core";

import { OverflowTextDirective } from "#app/shared/ui/overflow-text";
import { getArchiveDownloadUrl, getArchiveMediaType } from "../../lib/archive-media";
import type { ArchiveFileFormat } from "../../model/archive.schema";
import { MediaViewerComponent } from "../media-viewer/media-viewer.component";

@Component({
    selector: "entity-archive-preview",
    imports: [OverflowTextDirective, MediaViewerComponent],
    host: { class: "block" },
    templateUrl: "./archive-preview.component.html",
})
export class ArchivePreviewComponent {
    readonly archiveId = input.required<string>();
    readonly source = input.required<ActivitySource>();
    readonly lastFile = input(false);
    readonly name = input.required<string | null>();
    readonly url = input.required<string | null>();
    readonly fileId = input.required<string | null>();
    readonly format = input<ArchiveFileFormat>();
    readonly imageError = output<void>();

    protected readonly downloadUrl = computed(() => {
        const fileId = this.fileId();
        return fileId ? getArchiveDownloadUrl(fileId) : null;
    });
    protected readonly interactive = computed(() => {
        const type = getArchiveMediaType(this.format());
        return type !== "image";
    });
}
