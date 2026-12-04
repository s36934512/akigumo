import { type ArchiveDisplayItem, ArchiveTypeSchema } from "@akigumo/contracts";

import { DatePipe } from "@angular/common";
import {
    Component,
    computed,
    effect,
    inject,
    input,
    output,
    signal,
} from "@angular/core";
import { injectQuery } from "@tanstack/angular-query-experimental";

import { OverlayPanelDirective } from "#app/shared/ui/overlay-panel";

import { ArchivePreviewService } from "../..";
import { getArchiveImageUrl } from "../../lib/archive-image";
import { ArchiveQuery } from "../../model/archive.query";
import { getArchiveIconPath } from "../../model/archive-icon";
import { ArchiveItemInteractionDirective } from "../archive-item-interaction/archive-item-interaction.directive";

@Component({
    selector: "entity-archive-list-item",
    standalone: true,
    imports: [OverlayPanelDirective, DatePipe, ArchiveItemInteractionDirective],
    templateUrl: "./archive-list-item.component.html",
    styleUrl: "./archive-list-item.component.scss",
    providers: [ArchivePreviewService],
})
export class ArchiveListItemComponent {
    private readonly archiveQuery = inject(ArchiveQuery);
    readonly preview = inject(ArchivePreviewService);

    readonly item = input.required<ArchiveDisplayItem>();
    readonly selected = input(false);
    readonly overlayDisabled = input(false);

    readonly archiveClick = output<string>();
    readonly archiveDoubleClick = output<string>();
    readonly archiveMiddleClick = output<string>();

    readonly imageErrorFileId = signal<string | null>(null);
    readonly previewErrorFileId = signal<string | null>(null);

    readonly childrenQuery = injectQuery(() =>
        this.archiveQuery.collection({
            scope: {
                type: "PARENT",
                parentId: this.archive().id,
            },
            page: 1,
            pageSize: 100,
            include: {
                currentFile: true,
            },
        }),
    );

    readonly archive = computed(() => this.item().archive);
    readonly currentFileId = computed(() => this.item().currentFileId ?? null);
    readonly iconPath = computed(() => getArchiveIconPath(this.archive().type));

    readonly previewItemList = computed<ArchiveDisplayItem[]>(() => {
        if (this.archive().type === ArchiveTypeSchema.enum.FILE_CONTAINER) {
            return [this.item()];
        }

        return (
            this.childrenQuery
                .data()
                ?.archiveList.filter(
                    (item) =>
                        item.archive.type ===
                        ArchiveTypeSchema.enum.FILE_CONTAINER,
                )
                .map((item) => ({
                    archive: item.archive,
                    currentFileId: item.currentFileId ?? null,
                })) ?? []
        );
    });

    readonly coverFileId = computed(
        () => this.previewItemList()[0]?.currentFileId ?? null,
    );

    readonly previewUrl = computed(() =>
        getArchiveImageUrl(
            this.preview.previewFileId(),
            this.previewErrorFileId(),
        ),
    );

    readonly previewName = computed(
        () => this.preview.previewName() ?? this.archive().name,
    );

    readonly coverUrl = computed(() =>
        getArchiveImageUrl(this.coverFileId(), this.imageErrorFileId()),
    );

    constructor() {
        effect(() => {
            this.preview.setItemList(this.previewItemList());
        });
    }

    protected onClick(): void {
        this.archiveClick.emit(this.archive().id);
    }

    protected onDoubleClick(): void {
        this.archiveDoubleClick.emit(this.archive().id);
    }

    protected onPreviewWheel(event: WheelEvent): void {
        if (this.preview.previewList().length <= 1) {
            return;
        }

        event.preventDefault();

        const delta = Math.sign(event.deltaY);

        if (delta === 0) return;

        if (delta > 0) {
            this.preview.showNext();
        } else {
            this.preview.showPrevious();
        }
    }

    onImageError(): void {
        const fileId = this.coverFileId();

        if (fileId) {
            this.imageErrorFileId.set(fileId);
        }
    }

    onPreviewImageError(): void {
        const fileId = this.preview.previewFileId();

        if (fileId) {
            this.previewErrorFileId.set(fileId);
        }
    }
}
