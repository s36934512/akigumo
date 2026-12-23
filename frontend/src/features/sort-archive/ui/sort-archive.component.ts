import {
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    moveItemInArray,
} from "@angular/cdk/drag-drop";
import { Component, computed, model, signal } from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DialogModule } from "@openng/optimus-ui/dialog";

import { CancellableDragDirective } from "#app/shared/ui/cancellable-drag";
import { InteractionDialogDirective } from "#app/shared/ui/interaction-dialog";
import {
    ARCHIVE_SORT_FIELDS,
    type ArchiveSortField,
    type ArchiveSortList,
    ArchiveSortSchema,
} from "#app/entities/archive";

@Component({
    selector: "feature-sort-archive",
    imports: [CancellableDragDirective, InteractionDialogDirective, ButtonModule, DialogModule, CdkDropList, CdkDrag, CdkDragHandle],
    templateUrl: "./sort-archive.component.html",
})
export class SortArchiveComponent {
    readonly sortList = model.required<ArchiveSortList>();

    protected readonly fieldList = ARCHIVE_SORT_FIELDS;
    protected readonly fieldLabelMap: Record<ArchiveSortField, string> = {
        position: "手動位置",
        name: "名稱",
        createdAt: "建立時間",
        updatedAt: "更新時間",
    };
    protected readonly summary = computed(() =>
        this.sortList()
            .map(
                ({ field, direction }) =>
                    this.fieldLabelMap[field] +
                    (direction === "asc" ? "升冪" : "降冪"),
            )
            .join("、"),
    );
    protected readonly editing = signal(false);
    protected readonly draftList = signal<ArchiveSortList>([]);
    protected readonly selectedFieldSet = computed(
        () => new Set(this.draftList().map((item) => item.field)),
    );

    protected openEditor(): void {
        this.draftList.set(this.sortList());
        this.editing.set(true);
    }

    protected addCondition(): void {
        const field = this.fieldList.find(
            (key) => !this.selectedFieldSet().has(key),
        );
        if (field) {
            this.draftList.update((list) => [
                ...list,
                { field, direction: "asc" },
            ]);
        }
    }

    protected removeCondition(index: number): void {
        if (this.draftList().length <= 1) return;
        this.draftList.update((list) => list.filter((_, i) => i !== index));
    }

    protected changeField(index: number, value: string): void {
        const field = this.fieldList.find((key) => key === value);
        if (!field || this.selectedFieldSet().has(field)) return;
        this.draftList.update((list) =>
            list.map((item, i) => (i === index ? { ...item, field } : item)),
        );
    }

    protected toggleDirection(index: number): void {
        this.draftList.update((list) =>
            list.map((item, i) =>
                i === index
                    ? {
                          ...item,
                          direction: item.direction === "asc" ? "desc" : "asc",
                      }
                    : item,
            ),
        );
    }

    protected moveCondition(from: number, to: number): void {
        if (from === to || to < 0 || to >= this.draftList().length) return;
        const nextList = [...this.draftList()];
        moveItemInArray(nextList, from, to);
        this.draftList.set(nextList);
    }

    protected resetSort(): void {
        this.draftList.set(ArchiveSortSchema.parse(undefined));
    }

    protected applySort(): void {
        const draft = this.draftList();
        const applied = this.sortList();
        if (
            draft.length !== applied.length ||
            draft.some(
                ({ field, direction }, index) =>
                    field !== applied[index].field ||
                    direction !== applied[index].direction,
            )
        ) {
            this.sortList.set(draft);
        }
        this.editing.set(false);
    }
}
