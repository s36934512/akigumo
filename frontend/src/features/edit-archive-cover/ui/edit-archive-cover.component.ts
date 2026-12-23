import { CancellableDragDirective } from "#app/shared/ui/cancellable-drag";
import { InteractionDialogDirective } from "#app/shared/ui/interaction-dialog";
import {
    CdkDrag,
    CdkDragHandle,
    CdkDropList,
    moveItemInArray,
} from "@angular/cdk/drag-drop";
import {
    Component,
    computed,
    inject,
    input,
    linkedSignal,
    signal,
} from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DialogModule } from "@openng/optimus-ui/dialog";
import { injectQuery } from "@tanstack/angular-query";
import { ArchiveQuery, getArchiveImageUrl } from "#app/entities/archive";
import { injectEditArchiveCoverMutation } from "../mutation/edit-archive-cover.mutation";

@Component({
    selector: "feature-edit-archive-cover",
    imports: [CancellableDragDirective, InteractionDialogDirective, ButtonModule, DialogModule, CdkDrag, CdkDragHandle, CdkDropList],
    templateUrl: "./edit-archive-cover.component.html",
})
export class EditArchiveCoverComponent {
    readonly archiveId = input.required<string>();
    private readonly archiveQuery = inject(ArchiveQuery);
    protected readonly editing = linkedSignal({
        source: this.archiveId,
        computation: () => false,
    });
    protected readonly query = injectQuery(() => ({
        ...this.archiveQuery.cover(this.archiveId(), true),
        enabled: this.editing(),
    }));
    protected readonly mutation = injectEditArchiveCoverMutation();
    protected readonly draftIdList = signal<string[] | null>(null);
    protected readonly candidateList = computed(
        () => this.query.data()?.candidateList ?? [],
    );
    protected readonly selectedIdList = computed(() => {
        const data = this.query.data();
        return (
            this.draftIdList() ??
            (data?.custom ? data.coverList.map((item) => item.containerId) : [])
        );
    });
    protected readonly selectedSet = computed(
        () => new Set(this.selectedIdList()),
    );
    protected readonly selectedList = computed(() => {
        const imageMap = new Map(
            this.candidateList().map((image) => [image.containerId, image]),
        );
        return this.selectedIdList().map((id) => imageMap.get(id));
    });
    protected readonly imageUrl = (id: string) => getArchiveImageUrl(id, null);
    protected openEditor() {
        this.draftIdList.set(null);
        this.mutation.reset();
        this.editing.set(true);
    }
    protected toggleImage(id: string) {
        const list = this.selectedIdList();
        this.draftIdList.set(
            this.selectedSet().has(id)
                ? list.filter((key) => key !== id)
                : [...list, id],
        );
    }
    protected moveImage(from: number, to: number) {
        const list = [...this.selectedIdList()];
        moveItemInArray(list, from, to);
        this.draftIdList.set(list);
    }
    protected saveCover() {
        const archiveId = this.archiveId();
        const orderedContainerIdList = this.draftIdList();
        if (!orderedContainerIdList || this.mutation.isPending()) return;
        this.mutation.mutate(
            { archiveId, orderedContainerIdList },
            {
                onSuccess: () => {
                    if (this.archiveId() === archiveId) this.editing.set(false);
                },
            },
        );
    }
}
