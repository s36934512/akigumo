import {
    type AfterViewInit,
    Component,
    CUSTOM_ELEMENTS_SCHEMA,
    type ElementRef,
    input,
    type OnDestroy,
    output,
    signal,
    viewChild,
} from "@angular/core";
import { ModelViewerElement } from "@google/model-viewer";

// The library shares one renderer. Release each scene's cached GLTF as soon
// as its last viewer disconnects. Only self-contained models are supported.
ModelViewerElement.modelCacheSize = 0;
ModelViewerElement.mapURLs((url) => {
    if (url.startsWith("blob:") || url.startsWith("data:")) return url;
    throw new Error("External GLB resources are unsupported");
});

@Component({
    selector: "entity-model-viewer",
    schemas: [CUSTOM_ELEMENTS_SCHEMA],
    host: {
        class: "relative flex min-h-0 flex-1 flex-col bg-slate-100 text-slate-900",
        "(click)": "$event.stopPropagation()",
        "(dblclick)": "$event.stopPropagation()",
        "(wheel)": "$event.stopPropagation()",
    },
    templateUrl: "./model-viewer.component.html",
})
export class ModelViewerComponent implements AfterViewInit, OnDestroy {
    readonly url = input.required<string>();
    readonly name = input.required<string>();
    readonly loaded = output<void>();
    readonly failed = output<void>();

    protected readonly ready = signal(false);
    protected readonly rotating = signal(false);
    protected readonly playing = signal(false);
    protected readonly animationList = signal<string[]>([]);

    private readonly model = viewChild.required<ElementRef<ModelViewerElement>>("model");
    private readonly controller = new AbortController();
    private objectUrl?: string;

    async ngAfterViewInit() {
        const { signal } = this.controller;
        try {
            // Fetch explicitly so closing a hover preview cancels large transfers.
            const response = await fetch(this.url(), { signal });
            if (!response.ok) throw new Error("Model download failed");
            const blob = await response.blob();
            const header = new DataView(await blob.slice(0, 12).arrayBuffer());
            if (
                header.getUint32(0) !== 0x676c5446 ||
                header.getUint32(4, true) !== 2 ||
                header.getUint32(8, true) !== blob.size
            ) {
                throw new Error("Invalid GLB 2.0 header");
            }
            if (signal.aborted) return;
            this.objectUrl = URL.createObjectURL(blob);
            this.model().nativeElement.src = this.objectUrl;
        } catch {
            if (!signal.aborted) this.failed.emit();
        }
    }

    protected onModelLoad() {
        this.animationList.set(this.model().nativeElement.availableAnimations);
        this.ready.set(true);
        this.loaded.emit();
    }

    protected resetCamera() {
        const model = this.model().nativeElement;
        this.rotating.set(false);
        model.resetTurntableRotation();
        model.cameraOrbit = "0deg 75deg 105%";
        model.cameraTarget = "auto auto auto";
        model.fieldOfView = "auto";
        model.jumpCameraToGoal();
    }

    protected toggleAnimation() {
        const model = this.model().nativeElement;
        if (model.paused) model.play();
        else model.pause();
    }

    ngOnDestroy() {
        this.controller.abort();
        const model = this.model().nativeElement;
        model.pause();
        model.autoRotate = false;
        model.src = null;
        if (this.objectUrl) URL.revokeObjectURL(this.objectUrl);
    }
}
