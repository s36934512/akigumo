import { ArchiveImpressionDirective } from "#app/entities/activity";
import { Component, computed, inject, input, signal } from "@angular/core";
import { RouterLink } from "@angular/router";
import { injectQuery } from "@tanstack/angular-query";

import { ArchiveQuery } from "#app/entities/archive";

@Component({
    selector: "feature-view-concept-archive",
    imports: [ArchiveImpressionDirective, RouterLink],
    templateUrl: "./view-concept-archive.component.html",
})
export class ViewConceptArchiveComponent {
    private readonly archiveQuery = inject(ArchiveQuery);

    readonly conceptId = input.required<string>();

    readonly includeEquivalent = signal(false);
    readonly referenceQuery = injectQuery(() =>
        this.archiveQuery.referenceByConcept(this.conceptId(), this.includeEquivalent()),
    );

    readonly availableList = computed(() => this.referenceQuery.data() ?? []);
}
