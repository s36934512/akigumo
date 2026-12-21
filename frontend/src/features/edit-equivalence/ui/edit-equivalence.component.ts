import {
    Component,
    computed,
    inject,
    input,
    linkedSignal,
    output,
    signal,
} from "@angular/core";
import { ButtonModule } from "@openng/optimus-ui/button";
import { injectQuery, QueryClient } from "@tanstack/angular-query";
import { ConceptQuery, createConceptSearch } from "#app/entities/concept";
import {
    buildStar,
    injectEquivalenceMutation,
} from "../mutation/equivalence.mutation";

@Component({
    selector: "feature-edit-equivalence",
    imports: [ButtonModule],
    templateUrl: "./edit-equivalence.component.html",
    host: { class: "block text-sm mb-4" },
})
export class EditEquivalenceComponent {
    private readonly query = inject(ConceptQuery);
    private readonly client = inject(QueryClient);
    readonly conceptId = input<string>();
    readonly selection = input<ReadonlyMap<string, string>>(new Map());
    readonly opened = output<string>();
    readonly submitted = output<void>();
    protected readonly change = injectEquivalenceMutation();
    protected readonly keyword = linkedSignal({
        source: this.conceptId,
        computation: () => "",
    });
    private readonly term = createConceptSearch(this.keyword);
    protected readonly selectedMap = linkedSignal(
        () => new Map<string, string>(this.conceptId() ? [] : this.selection()),
    );
    protected readonly selectedNameList = computed(() =>
        [...this.selectedMap().values()].join("、"),
    );
    protected readonly busy = signal(false);
    protected readonly message = linkedSignal({
        source: this.conceptId,
        computation: () => "",
    });
    protected readonly equivalent = injectQuery(() => ({
        ...this.query.equivalence(this.conceptId() ?? ""),
        enabled: !!this.conceptId(),
    }));
    protected readonly search = injectQuery(() => ({
        ...this.query.list({ search: this.term(), pageSize: 30 }),
        enabled: !!this.conceptId() && !!this.term(),
    }));
    protected readonly memberList = computed(
        () => this.equivalent.data()?.memberList ?? [],
    );
    protected readonly candidateList = computed(
        () =>
            this.search
                .data()
                ?.conceptList.filter(
                    (item) =>
                        item.id !== this.conceptId() &&
                        !this.memberList().some(
                            (member) => member.direct && member.id === item.id,
                        ),
                ) ?? [],
    );
    protected toggle(id: string, name: string) {
        const next = new Map(this.selectedMap());
        if (next.has(id)) next.delete(id);
        else next.set(id, name);
        this.selectedMap.set(next);
    }
    protected async apply(removeId?: string) {
        const center = this.conceptId();
        const idList = removeId ? [removeId] : [...this.selectedMap().keys()];
        const itemList = buildStar(idList, center);
        if (!itemList.length || this.busy()) return;
        this.busy.set(true);
        this.message.set("");
        try {
            if (!removeId) {
                const groupMap = new Map<string, string>();
                const previewList = await Promise.all(
                    (center ? [center, ...idList] : idList).map((id) =>
                        this.client.fetchQuery({
                            ...this.query.equivalence(id),
                            staleTime: 0,
                        }),
                    ),
                );
                for (const preview of previewList) {
                    if (preview.groupId)
                        groupMap.set(
                            preview.groupId,
                            [
                                this.selectedMap().get(preview.conceptId) ??
                                    "目前概念",
                                ...preview.memberList.map((item) => item.name),
                            ].join("、"),
                        );
                }
                if (
                    !window.confirm(
                        [
                            `將指定 ${itemList.length} 條直接等價關係。`,
                            groupMap.size
                                ? "可能合併或擴充以下集合"
                                : "選取的概念目前沒有等價集合。",
                            ...groupMap.values(),
                        ].join("\n"),
                    )
                )
                    return;
            }
            await this.change.mutateAsync({
                action: removeId ? "remove" : "add",
                itemList,
            });
            if (!removeId) {
                this.selectedMap.set(new Map());
                this.keyword.set("");
                this.submitted.emit();
            }
            this.message.set("已送出，等待圖譜更新。");
        } catch {
            this.message.set("無法取得集合或送出變更，請重試。");
        } finally {
            this.busy.set(false);
        }
    }
}
