import {
    Component,
    DestroyRef,
    type ElementRef,
    inject,
    input,
    output,
    signal,
    viewChild,
    type AfterViewInit,
} from "@angular/core";
import type { PDFDocumentProxy, RenderTask } from "pdfjs-dist";
import type { MediaChange } from "#app/entities/activity";

@Component({
    selector: "entity-pdf-viewer",
    host: {
        class: "flex min-h-0 flex-1 flex-col bg-slate-900 text-white",
        "(click)": "$event.stopPropagation()",
        "(dblclick)": "$event.stopPropagation()",
        "(wheel)": "$event.stopPropagation()",
    },
    template: ` <div class="flex flex-wrap items-center justify-center gap-3 p-2">
            <button
                type="button"
                [disabled]="busy() || index() === 0"
                (click)="renderPage(index() - 1)"
            >
                上一頁
            </button>
            <label
                >第
                <input
                    #page
                    type="number"
                    class="w-20 rounded bg-white px-2 text-slate-900"
                    min="1"
                    [max]="total()"
                    [disabled]="busy()"
                    [value]="index() + 1"
                    (change)="renderPage(page.valueAsNumber - 1)"
                />
                / {{ total() }} 頁</label
            >
            <button
                type="button"
                [disabled]="busy() || index() + 1 >= total()"
                (click)="renderPage(index() + 1)"
            >
                下一頁
            </button>
        </div>
        <div class="min-h-0 flex-1 overflow-auto" [attr.aria-busy]="busy()">
            <canvas
                #canvas
                class="mx-auto max-w-full"
                role="img"
                [attr.aria-label]="name() + ' 第 ' + (index() + 1) + ' 頁'"
            ></canvas>
        </div>`,
})
export class PdfViewerComponent implements AfterViewInit {
    readonly url = input.required<string>();
    readonly name = input.required<string>();
    readonly initialIndex = input(0);
    readonly changed = output<MediaChange>();
    readonly failed = output<void>();
    protected readonly index = signal(0);
    protected readonly total = signal(0);
    protected readonly busy = signal(true);
    private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>("canvas");
    private readonly destroyRef = inject(DestroyRef);
    private pdf?: PDFDocumentProxy;
    private task?: RenderTask;

    async ngAfterViewInit() {
        try {
            const lib = await import("pdfjs-dist/legacy/build/pdf.mjs");
            if (this.destroyRef.destroyed) return;
            lib.GlobalWorkerOptions.workerSrc = "/pdfjs/build/pdf.worker.min.mjs";
            const loading = lib.getDocument({
                url: this.url(),
                isEvalSupported: false,
                wasmUrl: "/pdfjs/wasm/",
                cMapUrl: "/pdfjs/cmaps/",
                standardFontDataUrl: "/pdfjs/standard_fonts/",
            });
            this.destroyRef.onDestroy(() => {
                this.task?.cancel();
                void loading.destroy();
            });
            this.pdf = await loading.promise;
            this.total.set(this.pdf.numPages);
            await this.renderPage(this.initialIndex());
        } catch {
            if (!this.destroyRef.destroyed) this.failed.emit();
        }
    }

    protected async renderPage(request: number) {
        if (!this.pdf || this.destroyRef.destroyed) return;
        const index = Math.min(Math.max(0, Math.trunc(request) || 0), this.pdf.numPages - 1);
        this.busy.set(true);
        try {
            const page = await this.pdf.getPage(index + 1);
            if (this.destroyRef.destroyed) return;
            const canvas = this.canvas().nativeElement;
            const base = page.getViewport({ scale: 1 });
            const viewport = page.getViewport({
                scale: Math.min(2, 2048 / Math.max(base.width, base.height)),
            });
            canvas.width = viewport.width;
            canvas.height = viewport.height;
            this.task = page.render({ canvas, viewport });
            await this.task.promise;
            if (this.destroyRef.destroyed) return;
            this.index.set(index);
            this.changed.emit({ pageIndex: index, completed: index === this.total() - 1 });
            this.busy.set(false);
            page.cleanup();
        } catch {
            if (!this.destroyRef.destroyed) this.failed.emit();
        }
    }
}
