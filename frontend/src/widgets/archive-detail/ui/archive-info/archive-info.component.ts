import { JsonPipe } from "@angular/common";
import { Component, computed, input } from "@angular/core";

import { ConceptChipComponent } from "#app/entities/concept";
import { RemoveArchiveConceptComponent } from "#app/features/remove-archive-concept";
import type { PostApiV1ArchiveId200ItemOutput } from "#app/shared/api/generated-zod/model";

@Component({
    selector: "widget-archive-info",
    imports: [JsonPipe, ConceptChipComponent, RemoveArchiveConceptComponent],
    templateUrl: "./archive-info.component.html",
    styleUrl: "./archive-info.component.scss",
})
export class ArchiveInfoComponent {
    readonly archiveDetail = input.required<PostApiV1ArchiveId200ItemOutput>();

    readonly conceptList = computed(() => this.archiveDetail().conceptList);
}
