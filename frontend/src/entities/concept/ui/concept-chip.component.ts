import { Component, input } from "@angular/core";
import { ChipModule } from "@openng/optimus-ui/chip";

import type { PostApiV1OntologyQuery200ConceptListItem } from "#app/shared/api/model";

@Component({
    selector: "entity-concept-chip",
    standalone: true,
    imports: [ChipModule],
    templateUrl: "./concept-chip.component.html",
})
export class ConceptChipComponent {
    readonly concept =
        input.required<PostApiV1OntologyQuery200ConceptListItem>();
}
