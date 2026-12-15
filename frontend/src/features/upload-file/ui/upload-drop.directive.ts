import { Directive, inject, input, output } from "@angular/core";

import { UploadFileService } from "../model/upload-file.service";

@Directive({
    selector: "[featuresUploadDrop]",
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
    private readonly uploadFileService = inject(UploadFileService);

    readonly disabled = input(false, {
        alias: "featuresUploadDropDisabled",
    });

    readonly draggingChange = output<boolean>();

    private dragDepth = 0;

    protected isDragging = false;

    onDragEnter(event: DragEvent): void {
        if (!this.hasFiles(event)) {
            return;
        }

        event.preventDefault();

        if (this.disabled()) {
            return;
        }

        this.dragDepth++;

        if (!this.isDragging) {
            this.setDragging(true);
        }
    }

    onDragOver(event: DragEvent): void {
        if (!this.hasFiles(event)) {
            return;
        }

        event.preventDefault();

        if (event.dataTransfer) {
            event.dataTransfer.dropEffect = this.disabled() ? "none" : "copy";
        }
    }

    onDragLeave(event: DragEvent): void {
        if (!this.isDragging) {
            return;
        }

        this.dragDepth = Math.max(0, this.dragDepth - 1);

        if (this.dragDepth === 0) {
            this.setDragging(false);
        }
    }

    onDrop(event: DragEvent): void {
        if (!this.hasFiles(event)) {
            return;
        }

        event.preventDefault();

        const items = event.dataTransfer?.items;

        this.resetDragging();

        if (!this.disabled() && items) {
            void this.uploadFileService.addFilesFromDataTransfer(items);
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

        if (this.isDragging) {
            this.setDragging(false);
        }
    }
}
