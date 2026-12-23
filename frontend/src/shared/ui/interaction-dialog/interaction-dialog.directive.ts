import { ChangeDetectorRef, DestroyRef, Directive, inject, type Type } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Dialog } from "@openng/optimus-ui/dialog";
import { DialogService, type DynamicDialogConfig } from "@openng/optimus-ui/dynamicdialog";
import { take } from "rxjs";
import { injectInteraction, InteractionService } from "#app/shared/model/interaction";

@Directive({ selector: "p-dialog[sharedInteractionDialog]" })
export class InteractionDialogDirective {
    constructor() {
        const dialog = inject(Dialog);
        const changeDetector = inject(ChangeDetectorRef);
        dialog.closeOnEscape = false;
        injectInteraction(
            {
                kind: "modal",
                handlers: {
                    CANCEL_CURRENT_ACTION: (event) => {
                        if (!dialog.closable || !dialog.visible) return false;
                        dialog.close(event);
                        changeDetector.markForCheck();
                        return true;
                    },
                },
            },
            dialog.renderDialog,
        );
    }
}

export function injectInteractionDialogService() {
    const dialog = inject(DialogService);
    const service = inject(InteractionService);
    const owner = inject(DestroyRef);
    return {
        open<T>(component: Type<T>, config: DynamicDialogConfig) {
            const ref = dialog.open(component, { ...config, closeOnEscape: false });
            if (ref) {
                const release = service.register({
                    kind: "modal",
                    handlers:
                        config.closable === false
                            ? {}
                            : { CANCEL_CURRENT_ACTION: () => ref.close() },
                });
                const detach = owner.onDestroy(release);
                ref.onDestroy.pipe(take(1), takeUntilDestroyed(owner)).subscribe(() => {
                    detach();
                    release();
                });
            }
            return ref;
        },
    };
}
