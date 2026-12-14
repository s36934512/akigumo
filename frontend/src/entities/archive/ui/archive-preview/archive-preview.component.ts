import { Component, input, output } from "@angular/core";

@Component({
    selector: "entity-archive-preview",
    host: { class: "block" },
    templateUrl: "./archive-preview.component.html",
})
export class ArchivePreviewComponent {
    readonly name = input.required<string | null>();
    readonly url = input.required<string | null>();
    readonly imageError = output<void>();
}
