import {
    Component,
    computed,
    effect,
    inject,
    input,
    output,
    signal,
} from "@angular/core";
import { injectInfiniteQuery, injectQuery } from "@tanstack/angular-query";

import type { PostApiV1ArchiveId200ItemOutput } from "#app/shared/api/generated-zod/model";
import { OverlayPanelDirective } from "#app/shared/ui/overlay-panel";
import { getArchiveImageUrl } from "../../lib/archive-image";
import { mergeArchiveList } from "../../model/archive.query";
import {
    type ArchivePreviewItem,
    ArchiveTypeSchema,
} from "../../model/archive.schema";
import { getArchiveIconPath } from "../../model/archive-icon";
import { ArchivePreviewQuery } from "../../model/archive-preview.query";
import { ArchivePreviewService } from "../../model/archive-preview.service";
import { ArchiveItemInteractionDirective } from "../archive-item-interaction/archive-item-interaction.directive";

@Component({
    selector: "entity-archive-card",
    standalone: true,
    imports: [OverlayPanelDirective, ArchiveItemInteractionDirective],
    templateUrl: "./archive-card.component.html",
    styleUrl: "./archive-card.component.scss",
    providers: [ArchivePreviewService],
})
export class ArchiveCardComponent {
    private readonly preview = inject(ArchivePreviewService);
    private readonly archivePreviewQuery = inject(ArchivePreviewQuery);

    readonly item =
        input.required<Omit<PostApiV1ArchiveId200ItemOutput, "conceptList">>();
    readonly selected = input(false);
    readonly overlayDisabled = input(false);

    readonly archiveClick = output<string>();
    readonly archiveDoubleClick = output<string>();
    readonly archiveMiddleClick = output<string>();

    readonly imageErrorFileId = signal<string | null>(null);
    readonly previewErrorFileId = signal<string | null>(null);
    readonly isActive = signal(false);
    readonly isFetchingPreview = signal(false);

    readonly archive = computed(() => this.item().archive);
    readonly currentFileId = computed(() => this.item().currentFileId ?? null);

    readonly iconPath = computed(() => getArchiveIconPath(this.archive().type));

    readonly isFileContainer = computed(
        () => this.archive().type === ArchiveTypeSchema.enum.FILE_CONTAINER,
    );

    readonly coverQuery = injectQuery(() => ({
        ...this.archivePreviewQuery.cover(this.archive().id),
        enabled: !this.isFileContainer(),
    }));

    readonly previewQuery = injectInfiniteQuery(() => ({
        ...this.archivePreviewQuery.collection(this.archive().id),
        enabled: this.isActive() && !this.isFileContainer(),
    }));

    readonly coverFileId = computed(() => {
        if (this.isFileContainer()) {
            return this.currentFileId();
        }

        return this.coverQuery.data()?.archiveList[0]?.currentFileId ?? null;
    });

    readonly coverUrl = computed(() =>
        getArchiveImageUrl(this.coverFileId(), this.imageErrorFileId()),
    );

    readonly previewItemList = computed<ArchivePreviewItem[]>(() => {
        if (this.isFileContainer()) {
            return [this.item()];
        }

        return mergeArchiveList(this.previewQuery.data()?.pages).map(
            (item) => ({
                archive: { id: item.archive.id, name: item.archive.name },
                currentFileId: item.currentFileId ?? null,
            }),
        );
    });

    readonly previewUrl = computed(() =>
        getArchiveImageUrl(
            this.preview.previewFileId(),
            this.previewErrorFileId(),
        ),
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
        event.preventDefault();

        const delta = Math.sign(event.deltaY);

        if (delta > 0) {
            void this.showNextPreview();
        } else if (delta < 0) {
            this.preview.showPrevious();
        }
    }

    protected onImageError(): void {
        const fileId = this.coverFileId();

        if (fileId) {
            this.imageErrorFileId.set(fileId);
        }
    }

    protected onPreviewImageError(): void {
        const fileId = this.preview.previewFileId();

        if (fileId) {
            this.previewErrorFileId.set(fileId);
        }
    }

    protected onPreviewOpen(): void {
        this.isActive.set(true);
    }

    protected onPreviewClose(): void {
        this.isActive.set(false);
    }

    protected async showNextPreview(): Promise<void> {
        if (this.isFetchingPreview()) {
            return;
        }

        if (!this.preview.isAtEnd()) {
            this.preview.showNext();
            return;
        }

        if (!this.previewQuery.hasNextPage()) {
            this.preview.showNext();
            return;
        }

        this.isFetchingPreview.set(true);

        try {
            const currentLength = this.preview.previewList().length;

            while (this.previewQuery.hasNextPage()) {
                const result = await this.previewQuery.fetchNextPage({
                    cancelRefetch: false,
                });
                if (result.isError || !result.data) return;

                if (this.preview.previewList().length > currentLength) {
                    this.preview.showNext();
                    return;
                }
            }

            this.preview.showNext();
        } finally {
            this.isFetchingPreview.set(false);
        }
    }
}
