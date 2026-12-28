import {
    Component,
    DestroyRef,
    inject,
    EnvironmentInjector,
    effect,
    computed,
    input,
    linkedSignal,
    output,
} from "@angular/core";

import {
    ActivityApi,
    type MediaChange,
    restorePosition,
    type ViewingPosition,
    ViewingSession,
    type ViewingTarget,
} from "#app/entities/activity";
import { PdfViewerComponent } from "../pdf-viewer/pdf-viewer.component";
import { PlaybackDirective } from "./playback.directive";
import { selectMediaViewer } from "../../lib/archive-media";
import type { ArchiveFileFormat } from "../../model/archive.schema";
import { ImageViewerComponent } from "../image-viewer/image-viewer.component";
import { ModelViewerComponent } from "../model-viewer/model-viewer.component";
import { VideoViewerComponent } from "../video-viewer/video-viewer.component";

@Component({
    selector: "entity-media-viewer",
    imports: [
        PlaybackDirective,
        PdfViewerComponent,
        ImageViewerComponent,
        VideoViewerComponent,
        ModelViewerComponent,
    ],
    templateUrl: "./media-viewer.component.html",
    host: {
        "(window:pagehide)": "session.flush()",
        "(document:visibilitychange)": "session.flush()",
        class: "flex min-h-0 min-w-0 flex-1 flex-col",
    },
})
export class MediaViewerComponent {
    readonly url = input.required<string>();
    readonly name = input.required<string>();
    readonly format = input<ArchiveFileFormat>();
    readonly compact = input(false);
    readonly imageError = output<void>();

    readonly target = input<ViewingTarget>();
    readonly saved = input<ViewingPosition>();
    readonly lastFile = input(false);
    private readonly injector = inject(EnvironmentInjector);
    protected readonly session = new ViewingSession((input) =>
        this.injector.get(ActivityApi).save(input),
    );
    protected readonly initial = computed(() =>
        restorePosition(this.target()?.fileId ?? "", this.saved()),
    );
    constructor() {
        const archiveId = computed(() => this.target()?.archiveId);
        let previousId: string | undefined;
        effect(() => {
            const id = archiveId();
            if (previousId && previousId !== id) this.session.close();
            previousId = id;
        });
        inject(DestroyRef).onDestroy(() => this.session.close());
    }
    protected record(change: MediaChange) {
        const target = this.target();
        if (target) this.session.update(target, change);
    }

    protected readonly viewer = computed(() => selectMediaViewer(this.format()));
    protected readonly failed = linkedSignal({
        source: this.url,
        computation: () => false,
    });
}
