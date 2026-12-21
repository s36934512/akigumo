import { Component, input, output } from "@angular/core";

import { OverflowTextDirective } from "#app/shared/ui/overflow-text";


@Component({
    selector: "entity-archive-preview",
    imports: [OverflowTextDirective],
    host: { class: "block" },
    templateUrl: "./archive-preview.component.html",
})
export class ArchivePreviewComponent {
    readonly name = input.required<string | null>();
    readonly url = input.required<string | null>();
    readonly imageError = output<void>();
}
