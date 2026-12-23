import { Directive, inject, input, output } from "@angular/core";

import { injectInteraction } from "#app/shared/model/interaction";
import {
    type UploadArchive,
    UploadFileService,
} from "../model/upload-file.service";

@Directive({
    selector: "[featuresUploadDrop]",
    exportAs: "uploadDrop",
    providers: [UploadFileService],
    host: {
        "[class.upload-drop--dragging]": "isDragging",
        "(dragenter)": "onDragEnter($event)",
        "(dragover)": "onDragOver($event)",
        "(dragleave)": "onDragLeave($event)",
        "(drop)": "onDrop($event)",
    },
})
export class UploadDropDirective {
    readonly service = inject(UploadFileService);
    readonly target = input<UploadArchive | undefined>(undefined, {
        alias: "featuresUploadTarget",
    });
    chooseFiles(input: HTMLInputElement) {
        const target = this.target();
        if (input.files && target)
            void this.service
                .addFilesFromFolderInput(input.files, target)
                .catch(() =>
                    this.service.reportFailure("請選擇有效且非空的檔案"),
                );
        input.value = "";
    }
    confirmCompression(mode: "KEEP" | "EXTRACT") {
        if (this.service.pending()?.target.id !== this.target()?.id) return;
        void this.service
            .confirmCompression(mode)
            .catch(() => this.service.reportFailure("請選擇有效且非空的檔案"));
    }

    // The collection keeps its marquee and drag feedback while the detail handles the files.
    readonly delegate = input(false, { alias: "featuresUploadDelegate" });
    readonly disabled = input(false, {
        alias: "featuresUploadDropDisabled",
    });

    readonly draggingChange = output<boolean>();

    private dragDepth = 0;
    private cancelled = false;

    constructor() {
        // A delegated target bubbles the drop to the owning detail view.
        injectInteraction({
            kind: "dragging",
            active: () => this.isDragging && !this.delegate(),
            handlers: {
                CANCEL_CURRENT_ACTION: () => {
                    this.cancelled = true;
                    this.setDragging(false);
                },
            },
        });
    }

    protected isDragging = false;

    onDragEnter(event: DragEvent): void {
        if (!this.hasFiles(event)) {
            return;
        }

        event.preventDefault();

        if (this.disabled()) {
            event.stopPropagation();
            return;
        }

        this.dragDepth++;

        if (!this.isDragging && !this.cancelled) {
            this.setDragging(true);
        }
    }

    onDragOver(event: DragEvent): void {
        if (!this.hasFiles(event)) {
            return;
        }

        event.preventDefault();

        if (this.disabled()) event.stopPropagation();
        if (event.dataTransfer) {
            event.dataTransfer.dropEffect = this.disabled() || this.cancelled ? "none" : "copy";
        }
    }

    onDragLeave(_event: DragEvent): void {
        this.dragDepth = Math.max(0, this.dragDepth - 1);
        if (this.dragDepth === 0) this.resetDragging();
    }

    onDrop(event: DragEvent): void {
        if (!this.hasFiles(event)) {
            return;
        }

        event.preventDefault();

        const items = event.dataTransfer?.items;

        const cancelled = this.cancelled;
        this.resetDragging();

        if (cancelled || this.disabled()) {
            event.stopPropagation();
            return;
        }
        if (!this.delegate() && items) {
            void this.service
                .addFilesFromDataTransfer(items, this.target())
                .catch(() =>
                    this.service.reportFailure("無法讀取檔案或檔案為空"),
                );
        }
    }

    private hasFiles(event: DragEvent): boolean {
        return Array.from(event.dataTransfer?.types ?? []).includes("Files");
    }

    private setDragging(value: boolean): void {
        this.isDragging = value;
        this.draggingChange.emit(value);
    }

    private resetDragging(): void {
        this.dragDepth = 0;
        this.cancelled = false;

        if (this.isDragging) {
            this.setDragging(false);
        }
    }
}
