import { Component, computed, input } from "@angular/core";

import { ConceptChipComponent } from "#app/entities/concept";
import type { GetApiV1IdArchiveId200 } from "#app/shared/api/model";

import { ArchiveConceptRemoveComponent } from "./archive-concept-remove";

@Component({
    selector: "feature-archive-info",
    standalone: true,
    imports: [ConceptChipComponent, ArchiveConceptRemoveComponent],
    templateUrl: "./archive-info.component.html",
    styleUrl: "./archive-info.component.scss",
})
export class ArchiveInfoComponent {
    readonly archiveDetail = input.required<GetApiV1IdArchiveId200>();

    readonly conceptList = computed(() => {
        return this.archiveDetail().conceptList;
    });
}
