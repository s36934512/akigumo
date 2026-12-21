import { TestBed } from "@angular/core/testing";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api";
import type { ConceptStatement } from "../../model/concept-statement";
import { ConceptStatementDialogComponent } from "./concept-statement-dialog.component";

const [place, key, country, region] = ["東京", "位於", "日本", "關東"].map(
    (name, index) => ({
        id: `00000000-0000-4000-8000-00000000000${index}`,
        name,
    }),
);
const workflowId = "00000000-0000-4000-8000-000000000009";
const original = { id: "21-0-0", subject: place, key, valueList: [country] };

async function renderDialog(
    statement?: ConceptStatement,
    remove = false,
    concept = place,
    appendTo?: ConceptStatement,
) {
    const submit = vi.fn().mockResolvedValue({ workflowId });
    const close = vi.fn();
    const search = vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }));
    TestBed.configureTestingModule({
        providers: [
            provideTanStackQuery(() => new QueryClient()),
            { provide: DynamicDialogRef, useValue: { close } },
            {
                provide: DefaultService,
                useValue: {
                    postApiV1OntologyPair: submit,
                    postApiV1OntologyQuery: search,
                },
            },
        ],
    });
    const fixture = TestBed.createComponent(ConceptStatementDialogComponent);
    fixture.componentRef.setInput("concept", concept);
    fixture.componentRef.setInput("statement", statement);
    fixture.componentRef.setInput("remove", remove);
    fixture.componentRef.setInput("appendTo", appendTo);
    const host: HTMLElement = fixture.nativeElement;
    const selectList = () => host.querySelectorAll<HTMLSelectElement>("select");
    fixture.detectChanges();
    if (!remove)
        await vi.waitFor(() => {
            fixture.detectChanges();
            if (statement)
                expect(selectList().length).toBeGreaterThanOrEqual(2);
            else
                expect(
                    host.querySelector('input[type="checkbox"]'),
                ).not.toBeNull();
        });
    function select(index: number, id: string) {
        const control = selectList()[index];
        control.value = id;
        control.dispatchEvent(new Event("change"));
        fixture.detectChanges();
    }
    function reverse() {
        host.querySelectorAll<HTMLInputElement>(
            'input[type="radio"]',
        )[1].click();
        fixture.detectChanges();
    }
    function pickValue(id: string) {
        const checkbox = host.querySelector<HTMLInputElement>(
            `input[type="checkbox"][value="${id}"]`,
        );
        if (!checkbox) throw new Error("Missing VALUE option");
        checkbox.click();
        fixture.detectChanges();
    }
    const save = () =>
        host.querySelectorAll<HTMLButtonElement>("footer button")[1];
    async function accept() {
        save().click();
        await vi.waitFor(() =>
            expect(close).toHaveBeenCalledWith({ workflowId }),
        );
        expect(submit).toHaveBeenCalledOnce();
        return submit.mock.calls[0][0];
    }
    return {
        fixture,
        host,
        select,
        selectList,
        pickValue,
        search,
        reverse,
        accept,
        save,
        submit,
    };
}

it.each(["SUBJECT", "VALUE"])(
    "searches and writes only the selected IDs in %s direction",
    async (role) => {
        const {
            fixture,
            host,
            select,
            search,
            reverse,
            accept,
            save,
            pickValue,
        } = await renderDialog();
        const incoming = role === "VALUE";
        if (incoming) reverse();
        expect(save().disabled).toBe(true);
        const inputList = host.querySelectorAll<HTMLInputElement>(
            'input[type="search"]',
        );
        const keyIndex = incoming ? 1 : 0;
        for (const [index, item] of [
            [keyIndex, key],
            [1 - keyIndex, country],
        ] as const) {
            inputList[index].value = item.name;
            inputList[index].dispatchEvent(new Event("input"));
            await vi.waitFor(() => {
                fixture.detectChanges();
                expect(search).toHaveBeenCalledWith(
                    expect.objectContaining({
                        search: item.name,
                        showDeleted: false,
                    }),
                );
                expect(host.querySelectorAll("select")).toHaveLength(
                    incoming ? 2 : 1,
                );
                if (!incoming)
                    expect(
                        host.querySelector('input[type="checkbox"]'),
                    ).not.toBeNull();
            });
            if (!incoming && item === country) pickValue(item.id);
            else select(index, item.id);
        }
        expect(host.textContent).toContain(
            incoming ? "日本 → 位於 → 東京" : "東京 → 位於 → 日本",
        );
        expect(await accept()).toEqual([
            {
                targetId: incoming ? country.id : place.id,
                pairList: [
                    {
                        statement: { id: key.id },
                        value: [{ id: incoming ? place.id : country.id }],
                    },
                ],
            },
        ]);
    },
);

it("prefills the KEY and submits a direction and KEY change in one request", async () => {
    const { reverse, select, accept, selectList } =
        await renderDialog(original);
    expect(selectList()[0].value).toBe(key.id);
    reverse();
    select(1, region.id);
    expect(await accept()).toEqual([
        {
            targetId: place.id,
            retireStatementId: original.id,
            removeValueIdList: [country.id],
            pairList: [],
        },
        {
            targetId: country.id,
            pairList: [
                { statement: { id: region.id }, value: [{ id: place.id }] },
            ],
        },
    ]);
});

it("submits a multi-selection in one pair and retains picks across searches", async () => {
    const { select, pickValue, host, fixture, accept } = await renderDialog();
    select(0, key.id);
    pickValue(country.id);
    const input = host.querySelectorAll<HTMLInputElement>(
        'input[type="search"]',
    )[1];
    input.value = region.name;
    input.dispatchEvent(new Event("input"));
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(1);
    });
    pickValue(region.id);
    expect(host.textContent).toContain("東京 → 位於 → 日本、關東");
    expect(await accept()).toEqual([
        {
            targetId: place.id,
            pairList: [
                {
                    statement: { id: key.id },
                    value: [{ id: country.id }, { id: region.id }],
                },
            ],
        },
    ]);
});

it("appends only new values under the original subject and KEY from a VALUE detail", async () => {
    const { selectList, host, pickValue, accept } = await renderDialog(
        undefined,
        false,
        country,
        original,
    );
    expect(selectList()).toHaveLength(0);
    expect(host.querySelector(`input[value="${country.id}"]`)).toBeNull();
    expect(host.querySelector(`input[value="${place.id}"]`)).toBeNull();
    pickValue(region.id);
    expect(await accept()).toEqual([
        {
            targetId: place.id,
            pairList: [
                { statement: { id: key.id }, value: [{ id: region.id }] },
            ],
        },
    ]);
});

it("changes only the selected value from KEY detail", async () => {
    const { select, accept } = await renderDialog(original, false, key);
    select(2, region.id);
    expect(await accept()).toEqual([
        {
            targetId: place.id,
            retireStatementId: original.id,
            removeValueIdList: [country.id],
            pairList: [
                {
                    statement: { id: key.id },
                    value: [{ id: region.id }],
                },
            ],
        },
    ]);
});

it("removes the exact version from VALUE without submitting a replacement", async () => {
    const { host, search, accept } = await renderDialog(
        original,
        true,
        country,
    );
    expect(host.textContent).toContain("東京 → 位於 → 日本");
    expect(search).not.toHaveBeenCalled();
    expect(await accept()).toEqual([
        {
            targetId: place.id,
            retireStatementId: original.id,
            removeValueIdList: [country.id],
            pairList: [],
        },
    ]);
});

it("submits selected values for removal without rewriting retained values", async () => {
    const { host, accept } = await renderDialog(
        { ...original, valueList: [country, region] },
        true,
    );
    expect(host.textContent).toContain("東京 → 位於 → 日本、關東");
    expect(await accept()).toEqual([
        {
            targetId: place.id,
            retireStatementId: original.id,
            removeValueIdList: [country.id, region.id],
            pairList: [],
        },
    ]);
});
