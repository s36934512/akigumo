import { computed, Injectable, signal } from "@angular/core";

import type { ArchivePreviewItem } from "./archive.schema";

@Injectable()
export class ArchivePreviewService {
    private readonly itemList = signal<ArchivePreviewItem[]>([]);
    private readonly selectedArchiveId = signal<string | null>(null);

    readonly previewList = computed(() =>
        this.itemList().filter((item) => item.currentFileId != null),
    );

    readonly previewIndex = computed(() => {
        const index = this.previewList().findIndex(
            (item) => item.archive.id === this.selectedArchiveId(),
        );

        return index >= 0 ? index : 0;
    });

    readonly previewItem = computed(
        () => this.previewList()[this.previewIndex()] ?? null,
    );

    readonly previewFileId = computed(
        () => this.previewItem()?.currentFileId ?? null,
    );

    readonly previewName = computed(
        () => this.previewItem()?.archive.name ?? null,
    );

    readonly isAtEnd = computed(() => {
        const list = this.previewList();

        return list.length > 0 && this.previewIndex() === list.length - 1;
    });

    setItemList(itemList: ArchivePreviewItem[]): void {
        const selectedId = this.selectedArchiveId();

        this.itemList.set(itemList);

        const exists = itemList.some(
            (item) =>
                item.archive.id === selectedId && item.currentFileId != null,
        );

        if (!exists) {
            this.selectedArchiveId.set(
                itemList.find((item) => item.currentFileId != null)?.archive
                    .id ?? null,
            );
        }
    }

    showPrevious(): void {
        this.selectByOffset(-1);
    }

    showNext(): void {
        this.selectByOffset(1);
    }

    private selectByOffset(offset: number): void {
        const list = this.previewList();

        if (list.length === 0) return;

        const nextIndex =
            (this.previewIndex() + offset + list.length) % list.length;

        this.selectedArchiveId.set(list[nextIndex].archive.id);
    }
}
