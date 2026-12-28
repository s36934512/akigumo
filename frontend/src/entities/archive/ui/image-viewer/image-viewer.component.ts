import { Component, input, output, signal } from "@angular/core";
import type { PanzoomInstance } from "@fancyapps/ui/dist/panzoom";

import { PanzoomDirective } from "#app/shared/lib/panzoom";
import { ArchiveMinimapComponent } from "../archive-minimap/archive-minimap.component";

@Component({
    selector: "entity-image-viewer",
    imports: [PanzoomDirective, ArchiveMinimapComponent],
    templateUrl: "./image-viewer.component.html",
    host: { class: "flex min-h-0 min-w-0 flex-1 flex-col" },
})
export class ImageViewerComponent {
    readonly url = input.required<string>();
    readonly name = input.required<string>();
    readonly compact = input.required<boolean>();
    readonly loaded = output<void>();
    readonly failed = output<void>();

    protected readonly ready = signal(false);
    protected readonly panzoom = signal<PanzoomInstance | null>(null);
}
