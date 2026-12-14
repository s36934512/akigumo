import {
    Component,
    computed,
    inject,
    input,
    type OnChanges,
    output,
    type SimpleChanges,
    signal,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ButtonModule } from "@openng/optimus-ui/button";
import { CheckboxModule } from "@openng/optimus-ui/checkbox";
import { InputTextModule } from "@openng/optimus-ui/inputtext";
import { injectInfiniteQuery } from "@tanstack/angular-query";

import {
    ConceptQuery,
    createConceptSearch,
    parseConceptMetadata,
} from "#app/entities/concept";
import type {
    PostApiV1ArchiveConceptPairBodyItemPairListItemValueItem,
    PostApiV1OntologyQuery200ConceptListItem,
} from "#app/shared/api/model";

type ValueItem = PostApiV1ArchiveConceptPairBodyItemPairListItemValueItem;

export interface ValueSelection {
    payload: ValueItem;
    label: string;
}

@Component({
    selector: "feature-select-value-concept",
    standalone: true,
    imports: [FormsModule, ButtonModule, CheckboxModule, InputTextModule],
    templateUrl: "./select-value-concept.component.html",
    styleUrl: "./select-value-concept.component.scss",
})
export class SelectValueConceptComponent implements OnChanges {
    private readonly conceptQuery = inject(ConceptQuery);

    readonly disabled = input(false);
    readonly resetKey = input(0);
    readonly selectionChange = output<ValueSelection[]>();

    readonly searchKeyword = signal("");
    readonly newValueName = signal("");
    readonly metadataText = signal("");
    readonly metadata = computed(() =>
        parseConceptMetadata(this.metadataText()),
    );
    readonly newValueList = signal<Extract<ValueItem, { name: string }>[]>([]);
    readonly newValueNameList = computed(() =>
        this.newValueList().map((value) => value.name),
    );

    /**
     * 保留已選取的 Concept 實體。
     * 搜尋條件改變或切換分頁時，不依賴目前頁面的查詢結果還原選取。
     */
    readonly selectedConceptMap = signal(
        new Map<string, PostApiV1OntologyQuery200ConceptListItem>(),
    );

    private readonly search = createConceptSearch(this.searchKeyword);
    readonly conceptListQuery = injectInfiniteQuery(() =>
        this.conceptQuery.infiniteList({
            showDeleted: false,
            search: this.search(),
            pageSize: 30,
        }),
    );

    readonly conceptList = computed(
        () =>
            this.conceptListQuery
                .data()
                ?.pages.flatMap((page) => page.conceptList) ?? [],
    );

    readonly selectedConceptList = computed(() =>
        Array.from(this.selectedConceptMap().values()),
    );

    readonly selectedValueList = computed<ValueSelection[]>(() => [
        ...this.selectedConceptList().map((concept) => ({
            payload: { id: concept.id },
            label: concept.name,
        })),
        ...this.newValueList().map((value) => ({
            payload: value,
            label: value.name,
        })),
    ]);

    readonly hasSelection = computed(() => this.selectedValueList().length > 0);

    ngOnChanges(changes: SimpleChanges): void {
        if (changes["resetKey"] && !changes["resetKey"].firstChange) {
            this.reset();
        }
    }

    setSearchKeyword(keyword: string): void {
        this.searchKeyword.set(keyword);
    }

    isSelected(conceptId: string): boolean {
        return this.selectedConceptMap().has(conceptId);
    }

    toggleConceptSelection(
        concept: PostApiV1OntologyQuery200ConceptListItem,
        checked: boolean,
    ): void {
        if (this.disabled()) {
            return;
        }

        this.selectedConceptMap.update((current) => {
            const next = new Map(current);

            if (checked) {
                next.set(concept.id, concept);
            } else {
                next.delete(concept.id);
            }

            return next;
        });

        this.emitSelection();
    }

    removeSelectedConcept(conceptId: string): void {
        if (this.disabled()) {
            return;
        }

        this.selectedConceptMap.update((current) => {
            const next = new Map(current);
            next.delete(conceptId);
            return next;
        });

        this.emitSelection();
    }

    setNewValueName(name: string): void {
        if (this.disabled()) {
            return;
        }

        this.newValueName.set(name);
    }

    addNewValue(): void {
        if (this.disabled()) {
            return;
        }

        const name = this.newValueName().trim();

        if (
            !this.metadata().valid ||
            !name ||
            this.hasDuplicateValueName(name)
        ) {
            return;
        }

        this.newValueList.update((current) => [
            ...current,
            { name, metadata: this.metadata().value },
        ]);
        this.metadataText.set("");
        this.newValueName.set("");
        this.emitSelection();
    }

    removeNewValue(name: string): void {
        if (this.disabled()) {
            return;
        }

        this.newValueList.update((current) =>
            current.filter((item) => item.name !== name),
        );

        this.emitSelection();
    }

    loadNextPage(): void {
        const query = this.conceptListQuery;

        if (query.hasNextPage() && !query.isFetching()) {
            query.fetchNextPage();
        }
    }

    private hasDuplicateValueName(name: string): boolean {
        const normalizedName = name.toLocaleLowerCase();

        const hasExistingName = this.selectedConceptList().some(
            (concept) => concept.name.toLocaleLowerCase() === normalizedName,
        );

        const hasNewName = this.newValueNameList().some(
            (item) => item.toLocaleLowerCase() === normalizedName,
        );

        return hasExistingName || hasNewName;
    }

    private reset(): void {
        this.searchKeyword.set("");
        this.newValueName.set("");
        this.newValueList.set([]);
        this.metadataText.set("");
        this.selectedConceptMap.set(new Map());
        this.emitSelection();
    }

    private emitSelection(): void {
        this.selectionChange.emit(this.selectedValueList());
    }
}
