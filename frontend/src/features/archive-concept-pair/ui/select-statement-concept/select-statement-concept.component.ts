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
import { InputTextModule } from "@openng/optimus-ui/inputtext";
import { injectInfiniteQuery } from "@tanstack/angular-query";

import { ConceptQuery, createConceptSearch } from "#app/entities/concept";
import type {
    PostApiV1ArchiveConceptPairBodyItemPairListItemStatement,
    PostApiV1OntologyQuery200ConceptListItem,
} from "#app/shared/api/model";

type AddMode = "existing" | "create";

export interface StatementSelection {
    payload: PostApiV1ArchiveConceptPairBodyItemPairListItemStatement;
    label: string;
}

@Component({
    selector: "feature-select-statement-concept",
    standalone: true,
    imports: [FormsModule, ButtonModule, InputTextModule],
    templateUrl: "./select-statement-concept.component.html",
    styleUrl: "./select-statement-concept.component.scss",
})
export class SelectStatementConceptComponent implements OnChanges {
    private readonly conceptQuery = inject(ConceptQuery);

    readonly disabled = input(false);
    readonly resetKey = input(0);

    readonly selectionChange = output<StatementSelection | null>();

    readonly mode = signal<AddMode>("existing");
    readonly searchKeyword = signal("");
    readonly selectedConcept =
        signal<PostApiV1OntologyQuery200ConceptListItem | null>(null);
    readonly newStatementName = signal("");

    private readonly search = createConceptSearch(this.searchKeyword);
    readonly conceptListQuery = injectInfiniteQuery(() => ({
        ...this.conceptQuery.infiniteList({
            showDeleted: false,
            search: this.search(),
            pageSize: 30,
        }),
        enabled: this.mode() === "existing",
    }));

    readonly conceptList = computed(
        () =>
            this.conceptListQuery
                .data()
                ?.pages.flatMap((page) => page.conceptList) ?? [],
    );

    readonly displayConceptList = computed(() => {
        const conceptList = this.conceptList();
        const selectedConcept = this.selectedConcept();

        if (
            !selectedConcept ||
            conceptList.some((concept) => concept.id === selectedConcept.id)
        ) {
            return conceptList;
        }

        return [selectedConcept, ...conceptList];
    });

    ngOnChanges(changes: SimpleChanges): void {
        if (changes["resetKey"] && !changes["resetKey"].firstChange) {
            this.reset();
        }
    }

    setMode(mode: AddMode): void {
        if (this.disabled()) {
            return;
        }

        if (mode === this.mode()) return;
        this.mode.set(mode);
        this.selectedConcept.set(null);
        this.newStatementName.set("");
        this.emitSelection(null);
    }

    setSearchKeyword(keyword: string): void {
        this.searchKeyword.set(keyword);
    }

    selectConcept(conceptId: string): void {
        if (this.disabled()) {
            return;
        }

        const concept =
            this.displayConceptList().find((item) => item.id === conceptId) ??
            null;

        if (!concept) {
            this.selectedConcept.set(null);
            this.emitSelection(null);
            return;
        }

        this.selectedConcept.set(concept);
        this.emitSelection({
            payload: { id: concept.id },
            label: concept.name,
        });
    }

    setNewStatementName(name: string): void {
        if (this.disabled()) {
            return;
        }

        this.newStatementName.set(name);

        const normalizedName = name.trim();

        this.emitSelection(
            normalizedName
                ? {
                      payload: { name: normalizedName },
                      label: normalizedName,
                  }
                : null,
        );
    }

    loadNextPage(): void {
        const query = this.conceptListQuery;

        if (query.hasNextPage() && !query.isFetching()) {
            query.fetchNextPage();
        }
    }

    private reset(): void {
        this.mode.set("existing");
        this.searchKeyword.set("");
        this.selectedConcept.set(null);
        this.newStatementName.set("");
        this.emitSelection(null);
    }

    private emitSelection(selection: StatementSelection | null): void {
        this.selectionChange.emit(selection);
    }
}
