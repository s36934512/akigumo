import { Directive, effect, ElementRef, inject, input } from "@angular/core";
import type { ActivitySource } from "../api/activity.api";
import { ImpressionService } from "../model/impression.service";

@Directive({ selector: "[archiveImpression]" })
export class ArchiveImpressionDirective {
    readonly archiveImpression = input.required<string>();
    readonly impressionSource = input.required<ActivitySource>();
    readonly impressionContext = input.required<string>();
    private readonly service = inject(ImpressionService);
    private readonly host = inject(ElementRef<HTMLElement>).nativeElement;

    constructor() {
        effect((onCleanup) => {
            const id = this.archiveImpression(),
                source = this.impressionSource(),
                context = this.impressionContext().slice(0, 400);
            if (!id || !this.service.visible() || typeof IntersectionObserver === "undefined")
                return;
            let timer: ReturnType<typeof setTimeout> | undefined;
            let active = true;
            const observer = new IntersectionObserver(
                (entries) => {
                    if (!active) return;
                    for (const entry of entries) {
                        if (!entry.isIntersecting || entry.intersectionRatio < 0.5) {
                            clearTimeout(timer);
                            timer = undefined;
                        } else
                            timer ??= setTimeout(() => {
                                if (!active || !this.host.isConnected) return;
                                this.service.record(id, source, context);
                                observer.disconnect();
                            }, 1000);
                    }
                },
                { threshold: [0.5] },
            );
            observer.observe(this.host);
            onCleanup(() => {
                active = false;
                clearTimeout(timer);
                observer.disconnect();
            });
        });
    }
}
