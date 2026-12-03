import { Component, computed, inject, input } from "@angular/core";
import { RouterLink } from "@angular/router";
import { injectQuery } from "@tanstack/angular-query-experimental";

import { ArchiveQuery } from "#app/entities/archive";

@Component({
    selector: "feature-view-concept-archive",
    standalone: true,
    imports: [RouterLink],
    templateUrl: "./view-concept-archive.component.html",
})
export class ViewConceptArchiveComponent {
    private readonly archiveQuery = inject(ArchiveQuery);

    readonly conceptId = input.required<string>();

    readonly referenceQuery = injectQuery(() =>
        this.archiveQuery.referenceByConcept(this.conceptId()),
    );

    readonly availableList = computed(() => {
        const reference = this.referenceQuery.data() ?? [];

        return reference;
    });
}
