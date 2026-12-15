import { inject, type Signal } from "@angular/core";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";

import { AddArchiveConceptDialogComponent } from "#app/features/add-archive-concept";
import { AddArchiveConceptPairDialogComponent } from "#app/features/add-archive-concept-pair";

export function injectArchiveConceptDialogs(archiveId: Signal<string>) {
    const dialog = inject(DialogService);
    const options = (header: string) => ({
        header,
        width: "40rem",
        modal: true,
        inputValues: { archiveId: archiveId() },
    });

    return {
        openConcept: () =>
            dialog.open(
                AddArchiveConceptDialogComponent,
                options("新增 Concept"),
            ),
        openPair: () =>
            dialog.open(
                AddArchiveConceptPairDialogComponent,
                options("新增 Concept Pair"),
            ),
    };
}
