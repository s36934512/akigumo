import {
    afterNextRender,
    Directive,
    ElementRef,
    effect,
    Injector,
    inject,
    input,
    output,
} from "@angular/core";
import {
    Panzoom,
    type PanzoomInstance,
    type PanzoomOptions,
} from "@fancyapps/ui/dist/panzoom";

@Directive({
    selector: "[sharedpanzoom]",
})
export class PanzoomDirective {
    private readonly el = inject(ElementRef<HTMLElement>);
    private readonly injector = inject(Injector);

    readonly enabled = input(false);
    readonly options = input<Partial<PanzoomOptions>>({});
    readonly panzoomChange = output<PanzoomInstance>();

    constructor() {
        effect((onCleanup) => {
            if (!this.enabled()) return;

            let instance: PanzoomInstance | undefined;
            const pendingRender = afterNextRender(
                () => {
                    if (!this.enabled()) return;
                    instance = Panzoom(
                        this.el.nativeElement,
                        this.options(),
                    ).init();
                    this.panzoomChange.emit(instance);
                },
                { injector: this.injector },
            );

            onCleanup(() => {
                pendingRender.destroy();
                instance?.destroy();
            });
        });
    }
}
