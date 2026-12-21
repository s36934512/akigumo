import { DatePipe } from "@angular/common";
import { Component, computed, input, output } from "@angular/core";

import { OverflowTextDirective } from "#app/shared/ui/overflow-text";
import type { PostApiV1ArchiveTrashQuery200Output } from "#app/shared/api/generated-zod/model";

type ArchiveDeletion = Extract<
    PostApiV1ArchiveTrashQuery200Output,
    { type: "TRASH" }
>["deletionList"][number];

@Component({
    selector: "widget-archive-deletion-card",
    imports: [OverflowTextDirective, DatePipe],
    templateUrl: "./archive-deletion-card.component.html",
    styleUrl: "./archive-deletion-card.component.scss",
})
export class ArchiveDeletionCardComponent {
    readonly deletion = input.required<ArchiveDeletion>();
    readonly selected = input(false);
    readonly expanded = input(false);

    readonly cardClick = output<void>();
    readonly cardDoubleClick = output<void>();
    readonly cardMiddleClick = output<void>();

    readonly archiveClick = output<string>();
    readonly archiveDoubleClick = output<string>();

    protected readonly primaryArchive = computed(
        () => this.deletion().selectedArchiveList[0]?.archive ?? null,
    );

    protected readonly remainingArchiveCount = computed(() =>
        Math.max(0, this.deletion().selectedArchiveList.length - 1),
    );

    protected readonly parentLabel = computed(() => {
        const parent = this.deletion().parent;

        return parent.type === "ROOT"
            ? "根目錄"
            : `父層 Archive (${parent.archiveId.slice(0, 8)})`;
    });

    protected onClick(): void {
        this.cardClick.emit();
    }

    protected onDoubleClick(event: MouseEvent): void {
        event.preventDefault();
        this.cardDoubleClick.emit();
    }

    protected onAuxClick(event: MouseEvent): void {
        if (event.button !== 1) return;

        event.preventDefault();
        this.cardMiddleClick.emit();
    }

    protected onArchiveClick(event: MouseEvent, archiveId: string): void {
        event.stopPropagation();
        this.archiveClick.emit(archiveId);
    }

    protected onArchiveDoubleClick(event: MouseEvent, archiveId: string): void {
        event.preventDefault();
        event.stopPropagation();
        this.archiveDoubleClick.emit(archiveId);
    }
}
