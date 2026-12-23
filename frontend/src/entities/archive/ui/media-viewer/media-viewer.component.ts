import {
    Component,
    computed,
    input,
    linkedSignal,
    output,
} from "@angular/core";

import { selectMediaViewer } from "../../lib/archive-media";
import type { ArchiveFileFormat } from "../../model/archive.schema";
import { ImageViewerComponent } from "../image-viewer/image-viewer.component";
import { ModelViewerComponent } from "../model-viewer/model-viewer.component";
import { VideoViewerComponent } from "../video-viewer/video-viewer.component";

@Component({
    selector: "entity-media-viewer",
    imports: [ImageViewerComponent, VideoViewerComponent, ModelViewerComponent],
    templateUrl: "./media-viewer.component.html",
    host: { class: "flex min-h-0 min-w-0 flex-1 flex-col" },
})
export class MediaViewerComponent {
    readonly url = input.required<string>();
    readonly name = input.required<string>();
    readonly format = input<ArchiveFileFormat>();
    readonly compact = input(false);
    readonly imageError = output<void>();

    protected readonly viewer = computed(() =>
        selectMediaViewer(this.format()),
    );
    protected readonly failed = linkedSignal({
        source: this.url,
        computation: () => false,
    });
}
