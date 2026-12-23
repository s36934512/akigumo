import { InteractionDialogDirective } from "#app/shared/ui/interaction-dialog";
import { DatePipe, DecimalPipe } from "@angular/common";
import {
    Component,
    computed,
    effect,
    inject,
    input,
    linkedSignal,
    untracked,
} from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { DialogModule } from "@openng/optimus-ui/dialog";
import { QueryClient } from "@tanstack/angular-query";
import { archiveQueryKey } from "#app/entities/archive";
import type { PostApiV1ArchiveUploadPlan200ItemListItem as Item } from "#app/shared/api/model";
import { UploadFileService } from "../../model/upload-file.service";
import { injectUploadPlanMutation } from "../../mutation/upload-plan.mutation";
import { injectUploadPlan } from "../../query/upload-plan.query";

@Component({
    selector: "feature-upload-plan",
    imports: [InteractionDialogDirective, DialogModule, ButtonModule, DatePipe, DecimalPipe],
    templateUrl: "./upload-plan.component.html",
})
export class UploadPlanComponent {
    readonly scope = input.required<string>();
    readonly service = inject(UploadFileService);
    readonly planId = computed(() =>
        this.service.active()?.scope === this.scope()
            ? (this.service.active()?.planId ?? "")
            : "",
    );
    readonly query = injectUploadPlan(this.planId);
    readonly mutation = injectUploadPlanMutation();
    readonly plan = this.query.data;
    readonly statusLabel = {
        PREPARING: "暫存與解析中",
        READY: "等待確認",
        EXECUTING: "執行中",
        COMPLETED: "已完成",
        CANCELLED: "已取消",
        EXPIRED: "已過期",
        FAILED: "處理失敗",
    };
    readonly resultLabel = {
        PENDING: "處理中",
        SKIP: "略過",
        SUCCESS: "完成",
        FAILED: "失敗",
    };
    readonly pageSize = 40;
    readonly stage = computed(() => this.planId() + this.plan()?.status);
    readonly page = linkedSignal({ source: this.stage, computation: () => 0 });
    readonly available = computed(
        () => this.plan()?.itemList.filter((item) => !item.sourceOnly) ?? [],
    );
    readonly order = linkedSignal({
        source: this.stage,
        computation: () => this.available().map((item) => item.id),
    });
    readonly selected = linkedSignal({
        source: this.stage,
        computation: () =>
            new Set(
                this.available()
                    .filter((i) => i.result !== "SKIP")
                    .map((i) => i.id),
            ),
    });
    readonly itemMap = computed(
        () => new Map(this.plan()?.itemList.map((item) => [item.id, item])),
    );
    readonly visibleList = computed(() =>
        this.order()
            .slice(
                this.page() * this.pageSize,
                (this.page() + 1) * this.pageSize,
            )
            .map((id) => this.itemMap().get(id))
            .filter((item) => item !== undefined),
    );
    readonly stats = computed(() => {
        const workSet = new Set<string>();
        let added = 0,
            versions = 0;
        for (const id of this.selected()) {
            let item: Item | undefined = this.itemMap().get(id);
            if (item?.action === "APPEND_FILE_VERSION") versions++;
            else added++;
            while (item) {
                if (item.workId) workSet.add(item.workId);
                item = item.sourceId
                    ? this.itemMap().get(item.sourceId)
                    : undefined;
            }
        }
        return {
            works: workSet.size,
            added,
            versions,
            skip: this.available().length - this.selected().size,
        };
    });
    readonly progress = computed(
        () =>
            this.plan()?.itemList.filter(
                (i) => i.result === "SUCCESS" || i.result === "FAILED",
            ).length ?? 0,
    );
    readonly runTotal = computed(
        () =>
            this.plan()?.itemList.filter((i) => i.result !== "SKIP").length ??
            0,
    );
    constructor() {
        // A page restored after an upload may have missed its SSE notification.
        const client = inject(QueryClient);
        effect(() => {
            const status = this.plan()?.status;
            if (status === "COMPLETED" || status === "FAILED") {
                untracked(() => {
                    void client.invalidateQueries({
                        queryKey: archiveQueryKey,
                    });
                    void client.invalidateQueries({ queryKey: ["statistics"] });
                });
            }
        });
        effect(() => {
            const scope = this.scope();
            untracked(() => {
                this.service.restore(scope);
                this.mutation.reset();
            });
        });
    }
    toggle(id: string) {
        const set = new Set(this.selected());
        if (set.has(id)) set.delete(id);
        else set.add(id);
        this.selected.set(set);
    }
    selectAll(all: boolean) {
        this.selected.set(new Set(all ? this.order() : []));
    }
    move(id: string, delta: number) {
        const list = [...this.order()];
        const index = list.indexOf(id);
        if (index < 0 || index + delta < 0 || index + delta >= list.length)
            return;
        list.splice(index, 1);
        list.splice(index + delta, 0, id);
        this.order.set(list);
        this.page.set(Math.floor((index + delta) / this.pageSize));
    }
    submit(command: "CONFIRM" | "CANCEL" | "RETRY") {
        if (this.mutation.isPending()) return;
        this.mutation.mutate(
            {
                planId: this.planId(),
                command,
                ...(command === "CONFIRM"
                    ? {
                          selectedIdList: this.order().filter((id) =>
                              this.selected().has(id),
                          ),
                      }
                    : {}),
            },
            {
                onSuccess: () => {
                    if (command === "CANCEL") this.close(true);
                },
            },
        );
    }
    close(cancel = false) {
        this.service.dismiss(cancel);
        this.mutation.reset();
    }
}
