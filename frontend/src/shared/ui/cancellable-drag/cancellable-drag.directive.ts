import { CdkDrag, DragDropRegistry } from "@angular/cdk/drag-drop";
import { DestroyRef, Directive, inject } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { InteractionService } from "#app/shared/model/interaction";

@Directive({ selector: "[cdkDrag][sharedCancellableDrag]" })
export class CancellableDragDirective {
    constructor() {
        const drag = inject(CdkDrag);
        const registry = inject(DragDropRegistry);
        const service = inject(InteractionService);
        let release: (() => void) | undefined;
        drag.started.pipe(takeUntilDestroyed()).subscribe(() => {
            release = service.register({
                kind: "dragging",
                handlers: {
                    CANCEL_CURRENT_ACTION: () => {
                        // End the CDK gesture without dispatching a DOM mouseup.
                        // CDK forwards this event to ended/dropped after cleanup.
                        registry.pointerUp.next(new MouseEvent("dragcancel"));
                    },
                },
            });
        });
        drag.released.pipe(takeUntilDestroyed()).subscribe(() => release?.());
        inject(DestroyRef).onDestroy(() => release?.());
    }
}
