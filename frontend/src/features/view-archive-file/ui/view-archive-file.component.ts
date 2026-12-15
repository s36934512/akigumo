import { Component, computed, input, linkedSignal } from "@angular/core";
import type { PanzoomInstance } from "@fancyapps/ui/dist/panzoom";

import { getArchiveImageUrl } from "#app/entities/archive";
import { PanzoomDirective } from "#app/shared/lib/panzoom";
import { ArchiveMinimapComponent } from "./archive-minimap/archive-minimap.component";

@Component({
    selector: "feature-view-archive-file",
    imports: [PanzoomDirective, ArchiveMinimapComponent],
    templateUrl: "./view-archive-file.component.html",
    styleUrl: "./view-archive-file.component.scss",
    host: { class: "flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden" },
})
export class ViewArchiveFileComponent {
    readonly fileId = input.required<string | null>();
    readonly name = input.required<string>();

    protected readonly fileUrl = computed(() =>
        getArchiveImageUrl(this.fileId(), null),
    );
    protected readonly downloadUrl = computed(() => {
        const id = this.fileId();
        return id ? `/api/v1/download/${encodeURIComponent(id)}` : null;
    });
    protected readonly imageState = linkedSignal({
        source: this.fileId,
        computation: (): "loading" | "ready" | "error" => "loading",
    });
    protected readonly panzoom = linkedSignal({
        source: this.fileId,
        computation: (): PanzoomInstance | null => null,
    });
}
