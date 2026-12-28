import { Component, computed, input } from "@angular/core";
import { type ArchiveDisplayItem, injectArchivePreviewModel } from "#app/entities/archive";
import type { ActivitySource, ViewingPosition } from "#app/entities/activity";
import { ViewArchiveFileComponent } from "../view-archive-file.component";

@Component({
    selector: "feature-archive-reader",
    imports: [ViewArchiveFileComponent],
    host: { class: "flex min-h-0 flex-1 flex-col" },
    template: ` @if (reader.locating()) {
            <p role="status" class="p-4">正在尋找上次觀看的檔案…</p>
        } @else {
            @if (reader.canNavigate()) {
                <div class="flex items-center justify-center gap-4 px-4 pt-3 text-sm">
                    <button type="button" (click)="reader.movePreview(-1)">上一個檔案</button>
                    <span class="max-w-1/2 truncate">{{ reader.name() }}</span>
                    <button type="button" (click)="reader.movePreview(1)">下一個檔案</button>
                </div>
            }
            <feature-view-archive-file
                [archiveId]="item().archive.id"
                [source]="source()"
                [saved]="saved()"
                [name]="reader.name() ?? item().archive.name"
                [fileId]="reader.fileId() ?? item().currentFileId"
                [format]="reader.fileId() ? reader.format() : item().currentFileFormat"
                [lastFile]="reader.lastFile()"
            />
        }`,
})
export class ArchiveReaderComponent {
    readonly item = input.required<ArchiveDisplayItem>();
    readonly saved = input<ViewingPosition>();
    readonly source = input<ActivitySource>();
    protected readonly reader = injectArchivePreviewModel(
        this.item,
        computed(() => undefined),
        computed(() => this.saved()?.fileId),
    );
    constructor() {
        this.reader.open();
    }
}
