import { JsonPipe } from "@angular/common";
import { Component, computed, input } from "@angular/core";

import { ConceptChipComponent } from "#app/entities/concept";
import type { PostApiV1ArchiveId200ItemOutput } from "#app/shared/api/generated-zod/model";

import { ArchiveConceptRemoveComponent } from "./archive-concept-remove";

@Component({
    selector: "feature-archive-info",
    standalone: true,
    imports: [JsonPipe, ConceptChipComponent, ArchiveConceptRemoveComponent],
    templateUrl: "./archive-info.component.html",
    styleUrl: "./archive-info.component.scss",
})
export class ArchiveInfoComponent {
    readonly archiveDetail = input.required<PostApiV1ArchiveId200ItemOutput>();

    readonly conceptList = computed(() => {
        return this.archiveDetail().conceptList;
    });
}
