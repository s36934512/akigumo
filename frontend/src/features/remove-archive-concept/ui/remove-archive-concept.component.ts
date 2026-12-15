import { Component, input } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";

import { injectRemoveArchiveConceptMutation } from "../mutation/remove-archive-concept.mutation";

@Component({
    selector: "feature-remove-archive-concept",
    imports: [ButtonModule],
    templateUrl: "./remove-archive-concept.component.html",
})
export class RemoveArchiveConceptComponent {
    protected readonly removeArchiveConceptMutation =
        injectRemoveArchiveConceptMutation();

    readonly archiveId = input.required<string>();
    readonly conceptId = input.required<string>();

    protected readonly isPending = this.removeArchiveConceptMutation.isPending;

    protected readonly status = this.removeArchiveConceptMutation.status;
    protected onRemove(): void {
        this.removeArchiveConceptMutation.mutate({
            archiveId: this.archiveId(),
            conceptIdList: [this.conceptId()],
        });
    }
}
