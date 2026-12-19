import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DefaultService } from "#app/shared/api";
import { AddArchiveConceptPairDialogComponent } from "./add-archive-concept-pair-dialog.component";
import { SelectStatementConceptComponent } from "./select-statement-concept/select-statement-concept.component";
import { SelectValueConceptComponent } from "./select-value-concept/select-value-concept.component";

const archiveId = "00000000-0000-4000-8000-000000000001";
const workflowId = "00000000-0000-4000-8000-000000000002";
const date = "2026-01-01T00:00:00Z";

async function renderPairDialog() {
    const submit = vi.fn().mockResolvedValue({ workflowId });
    const submitted = vi.fn();
    const concept = {
        id: "00000000-0000-4000-8000-000000000003",
        name: "Alpha",
        description: null,
        createdAt: date,
        updatedAt: date,
        version: 1,
        deletedAt: null,
        verifiedAt: null,
        verifiedBy: null,
    };
    const list = vi.fn().mockResolvedValue({
        conceptList: [concept],
        pagination: {
            total: 1,
            pageSize: 30,
            page: 1,
            totalPage: 1,
            hasNextPage: false,
        },
    });
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(
                () =>
                    new QueryClient({
                        defaultOptions: { queries: { retry: false } },
                    }),
            ),
            { provide: DynamicDialogRef, useValue: { close: vi.fn() } },
            {
                provide: DefaultService,
                useValue: {
                    postApiV1ArchiveConceptPair: submit,
                    postApiV1OntologyQuery: list,
                    postApiV1ArchiveId: async () => [
                        {
                            archive: {
                                id: archiveId,
                                name: "Book",
                                type: "WORK",
                                status: "ACTIVE",
                                description: null,
                                publishedDate: null,
                                createdAt: date,
                                updatedAt: date,
                                deletedAt: null,
                            },
                            currentFileId: null,
                            conceptList: [],
                        },
                    ],
                },
            },
        ],
    });
    const fixture = TestBed.createComponent(
        AddArchiveConceptPairDialogComponent,
    );
    fixture.componentRef.setInput("archiveId", archiveId);
    const dialog = fixture.componentInstance;
    dialog.submitted.subscribe(submitted);
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(
            fixture.debugElement
                .query(By.directive(SelectValueConceptComponent))
                ?.injector.get(SelectValueConceptComponent)
                .conceptList(),
        ).toHaveLength(1);
    });
    const statement = fixture.debugElement
        .query(By.directive(SelectStatementConceptComponent))
        .injector.get(SelectStatementConceptComponent);
    const value = fixture.debugElement
        .query(By.directive(SelectValueConceptComponent))
        .injector.get(SelectValueConceptComponent);
    return {
        fixture,
        dialog,
        submit,
        submitted,
        concept,
        statement,
        value,
        list,
    };
}

it("shares the initial list, rejects duplicate or malformed values and resets both selectors after adding a pair", async () => {
    const { fixture, dialog, statement, value, concept, list } =
        await renderPairDialog();
    expect(list).toHaveBeenCalledOnce();
    statement.setMode("create");
    statement.setNewStatementName("   ");
    value.toggleConceptSelection(concept, true);
    expect(dialog.canAddPair()).toBe(false);
    statement.setNewStatementName("  Author  ");
    value.setNewValueName(" alpha ");
    value.addNewValue();
    value.setNewValueName(" Beta ");
    value.metadataText.set("{");
    value.addNewValue();
    expect(value.newValueList()).toEqual([]);

    value.metadataText.set('{"rank":0}');
    value.addNewValue();
    value.setNewValueName("BETA");
    value.addNewValue();
    expect(dialog.canAddPair()).toBe(true);
    dialog.addPair();
    fixture.detectChanges();

    expect(dialog.pairList()).toMatchObject([
        {
            statement: { name: "Author" },
            value: [
                { id: concept.id },
                { name: "Beta", metadata: { rank: 0 } },
            ],
        },
    ]);
    expect(statement.mode()).toBe("existing");
    expect(value.hasSelection()).toBe(false);
    expect(dialog.canAddPair()).toBe(false);
    expect(dialog.canSubmit()).toBe(true);
    dialog.removePair(0);
    expect(dialog.canSubmit()).toBe(false);
});

it("retains the draft on rejection and emits the accepted workflow id without sending UI labels", async () => {
    const { fixture, dialog, statement, value, concept, submit, submitted } =
        await renderPairDialog();
    submit.mockRejectedValueOnce(new Error("offline"));
    statement.selectConcept(concept.id);
    value.setNewValueName("New");
    value.metadataText.set("false");
    value.addNewValue();
    dialog.addPair();
    fixture.detectChanges();
    dialog.submit();

    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(
            fixture.nativeElement.querySelector('[role="alert"]')?.textContent,
        ).toContain("送出失敗");
    });
    expect(submitted).not.toHaveBeenCalled();
    expect(dialog.canSubmit()).toBe(true);
    dialog.submit();
    await vi.waitFor(() =>
        expect(submitted).toHaveBeenCalledExactlyOnceWith(workflowId),
    );
    const body = [
        {
            targetId: archiveId,
            pairList: [
                {
                    statement: { id: concept.id },
                    value: [{ name: "New", metadata: false }],
                },
            ],
        },
    ];
    expect(submit.mock.calls).toEqual([[body], [body]]);
    expect(dialog.pairList()).toEqual([]);
});
