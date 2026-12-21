import { Component, input, output } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import {
    ActivatedRoute,
    convertToParamMap,
    provideRouter,
    Router,
} from "@angular/router";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { BehaviorSubject } from "rxjs";
import { vi } from "vitest";

import {
    conceptRelationshipQueryKey,
    type RelationshipEntityReference,
} from "#app/entities/concept";
import { DefaultService } from "#app/shared/api";
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail";
import { ConceptExplorerComponent } from "#app/widgets/concept-explorer";

import { ConceptGraphComponent } from "./concept-graph/concept-graph.component";
import { ConceptPageComponent } from "./concept-page.component";

@Component({ selector: "widget-concept-explorer", template: "" })
class TestGraph {
    readonly elements = input.required<unknown>();
    readonly selectedNode = input<RelationshipEntityReference | null>();
    readonly nodeSelect = output<RelationshipEntityReference>();
    readonly nodeDoubleClick = output<RelationshipEntityReference>();
    readonly nodeMiddleClick = output<RelationshipEntityReference>();
}

function renderPage() {
    const queryParamMap = new BehaviorSubject(
        convertToParamMap({ conceptId: "a" }),
    );
    const pagination = {
        page: 1,
        pageSize: 30,
        total: 1,
        totalPage: 1,
        hasNextPage: false,
    };
    const concept = {
        id: "a",
        name: "Alpha",
        description: null,
        version: 1,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
        deletedAt: null,
        verifiedAt: null,
        verifiedBy: null,
    };
    const getRelationship = vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    );
    const getArchive = vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ]);
    const getParents = vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }));
    const group = { nodeList: [concept], pagination };
    const resolve = vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    );
    TestBed.configureTestingModule({
        providers: [
            provideRouter([{ path: "archive/:archiveId", children: [] }]),
            { provide: ActivatedRoute, useValue: { queryParamMap } },
            provideTanStackQuery(
                () =>
                    new QueryClient({
                        defaultOptions: { queries: { retry: false } },
                    }),
            ),
            {
                provide: DefaultService,
                useValue: {
                    postApiV1OntologyQuery: async () => ({
                        conceptList: [concept],
                        pagination,
                    }),
                    postApiV1OntologyRelationship: getRelationship,
                    postApiV1OntologyResolver: resolve,
                    postApiV1ArchiveReference: async () => [],
                    postApiV1ArchiveId: getArchive,
                    postApiV1ArchiveParents: getParents,
                },
            },
        ],
    });
    const graphOverride = {
        remove: { imports: [ConceptExplorerComponent] },
        add: { imports: [TestGraph] },
    };
    TestBed.overrideComponent(ConceptGraphComponent, graphOverride);
    TestBed.overrideComponent(ConceptPageComponent, graphOverride);
    const fixture = TestBed.createComponent(ConceptPageComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const waitForTitle = (title: string) =>
        vi.waitFor(() => {
            fixture.detectChanges();
            expect(
                host.querySelector("aside header h2")?.textContent?.trim(),
            ).toBe(title);
        });
    return {
        queryParamMap,
        fixture,
        host,
        getRelationship,
        getArchive,
        getParents,
        resolve,
        waitForTitle,
    };
}

it("keeps both graphs and their data when switching between same-id Archive and Concept panels and closing", async () => {
    const {
        fixture,
        host,
        getRelationship,
        getArchive,
        getParents,
        resolve,
        waitForTitle,
    } = renderPage();
    await waitForTitle("Alpha");
    host.querySelectorAll<HTMLButtonElement>("header button")[1].click();
    const getGraph = (selector: string) =>
        fixture.debugElement
            .query(By.css(`${selector} widget-concept-explorer`))
            .injector.get(TestGraph);
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(getGraph("page-concept-graph").elements()).toMatchObject({
            nodes: [{ data: { id: "CONCEPT:a" } }],
        });
    });
    const main = getGraph("page-concept-graph");
    const relationship = getGraph("aside");
    host.querySelectorAll<HTMLButtonElement>(
        "page-concept-graph button",
    )[1].click();
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(main.elements()).toMatchObject({
            nodes: [
                { data: { id: "CONCEPT:a" } },
                { data: { id: "CONCEPT:b" } },
            ],
        });
    });
    const mainElements = main.elements();
    const relationshipElements = relationship.elements();
    expect(relationshipElements).toMatchObject({
        nodes: [{ data: { id: "CONCEPT:a" } }, { data: { id: "ARCHIVE:a" } }],
    });

    const archive = { entityType: "ARCHIVE", id: "a" } as const;
    relationship.nodeSelect.emit(archive);
    await waitForTitle("Archive A");
    expect(host.querySelector("page-concept-detail")).toBeNull();
    const panel = fixture.debugElement
        .query(By.directive(ArchiveDetailPanelComponent))
        .injector.get(ArchiveDetailPanelComponent);
    expect(panel.parent()).toBeUndefined();
    expect(getArchive).toHaveBeenCalledExactlyOnceWith({ archiveId: "a" });
    expect(getParents).toHaveBeenCalledExactlyOnceWith({ archiveId: "a" });
    expect(host.querySelector("aside nav")?.textContent).toContain("ROOT");
    expect(host.querySelector("aside")?.textContent).not.toContain("刪除");
    expect(relationship.selectedNode()).toEqual(archive);
    panel.closed.emit();
    fixture.detectChanges();
    expect(host.querySelector("widget-archive-detail-panel")).toBeNull();
    expect(relationship.selectedNode()).toBeNull();

    main.nodeSelect.emit(archive);
    await waitForTitle("Archive A");
    relationship.nodeSelect.emit({ entityType: "CONCEPT", id: "a" });
    await waitForTitle("Alpha");
    expect(host.querySelector("widget-archive-detail-panel")).toBeNull();
    host.querySelector<HTMLButtonElement>(
        '[aria-label="關閉詳細面板"]',
    )?.click();
    fixture.detectChanges();
    expect(host.querySelector("page-concept-detail")).toBeNull();
    expect(getGraph("page-concept-graph")).toBe(main);
    expect(getGraph("aside")).toBe(relationship);
    expect(main.elements()).toBe(mainElements);
    expect(relationship.elements()).toBe(relationshipElements);
    expect(getRelationship).toHaveBeenCalledOnce();
    expect(resolve).toHaveBeenCalledTimes(2);
    expect(resolve).toHaveBeenLastCalledWith({
        operation: "NEIGHBORS",
        conceptId: "a",
        cursor: "next",
    });
});

it("shows each Concept statement once with its actual roles and follows the selected KEY", async () => {
    const { fixture, host, waitForTitle, getRelationship } = renderPage();
    await waitForTitle("Alpha");
    const response = await getRelationship.mock.results[0].value;
    const ref = (id: string) => ({ id, entityType: "CONCEPT" });
    const pair = (
        id: string,
        subject: string,
        keyConceptId: string,
        value: string,
    ) => ({
        id,
        subject: ref(subject),
        type: "old key",
        keyConceptId,
        valueList: [ref(value)],
    });
    TestBed.inject(QueryClient).setQueryData(conceptRelationshipQueryKey("a"), {
        ...response,
        conceptList: [
            ...response.conceptList,
            { id: "b", name: "Beta" },
            { id: "k", name: "Key" },
            { id: "c", name: "Gamma" },
            { id: "d", name: "Delta" },
        ],
        statementList: [
            {
                ...pair("1", "a", "k", "b"),
                valueList: [ref("b"), ref("c"), ref("d")],
            },
            pair("2", "b", "k", "a"),
            pair("3", "b", "a", "k"),
            pair("4", "b", "k", "k"),
            {
                ...pair("5", "a", "k", "b"),
                subject: { id: "a", entityType: "ARCHIVE" },
            },
        ],
    });
    const rowList = () =>
        host.querySelectorAll("feature-edit-concept-statement li");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(rowList()).toHaveLength(4);
    });
    expect(
        Array.from(rowList(), (row) => row.textContent?.replace(/\s/g, "")),
    ).toEqual([
        expect.stringMatching(/^SUBJECT.*Alpha→Key→Beta/),
        expect.stringMatching(/^VALUE.*Beta→Key→Alpha/),
        expect.stringMatching(/^KEY.*Beta→Alpha→Key/),
        expect.stringMatching(/^等價Concept的關聯Beta→Key→Key/),
    ]);
    expect(getRelationship).toHaveBeenCalledOnce();
    const group = rowList()[0];
    expect(group.querySelectorAll("input")).toHaveLength(3);
    const open = vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValue(null);
    group.querySelector<HTMLButtonElement>("button")?.click();
    expect(open).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
            inputValues: expect.objectContaining({
                appendTo: expect.objectContaining({
                    id: "1",
                    key: { id: "k", name: "Key" },
                }),
            }),
        }),
    );
    group
        .querySelector<HTMLButtonElement>('[aria-label="編輯關聯 Gamma"]')
        ?.click();
    expect(open).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
            inputValues: expect.objectContaining({
                statement: expect.objectContaining({
                    id: "1",
                    valueList: [{ id: "c", name: "Gamma" }],
                }),
            }),
        }),
    );
    group.querySelectorAll("input")[0].click();
    group.querySelectorAll("input")[2].click();
    fixture.detectChanges();
    Array.from(group.querySelectorAll("button"))
        .find((item) => item.textContent?.includes("移除所選"))
        ?.click();
    expect(open).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
            inputValues: expect.objectContaining({
                remove: true,
                statement: expect.objectContaining({
                    id: "1",
                    valueList: [
                        { id: "b", name: "Beta" },
                        { id: "d", name: "Delta" },
                    ],
                }),
            }),
        }),
    );
    open.mockRestore();
    const keyButton = Array.from(rowList()[0].querySelectorAll("button")).find(
        (button) => button.textContent?.trim() === "Key",
    );
    keyButton?.click();
    await vi.waitFor(() =>
        expect(getRelationship).toHaveBeenLastCalledWith({ conceptId: "k" }),
    );
});

it("routes Archive double clicks and opens middle clicks in a new tab without changing selection", async () => {
    const { fixture, waitForTitle, getArchive } = renderPage();
    await waitForTitle("Alpha");
    const graph = fixture.debugElement
        .query(By.directive(TestGraph))
        .injector.get(TestGraph);
    const router = TestBed.inject(Router);
    const open = vi.spyOn(window, "open").mockReturnValue(null);
    const archive = { entityType: "ARCHIVE", id: "a" } as const;
    const concept = { entityType: "CONCEPT", id: "a" } as const;
    graph.nodeDoubleClick.emit(concept);
    graph.nodeMiddleClick.emit(concept);
    graph.nodeMiddleClick.emit(archive);
    expect(open).toHaveBeenCalledExactlyOnceWith(
        "/archive/a",
        "_blank",
        "noopener,noreferrer",
    );
    expect(graph.selectedNode()).toEqual(concept);
    expect(router.url).toBe("/");
    graph.nodeDoubleClick.emit(archive);
    await vi.waitFor(() => expect(router.url).toBe("/archive/a"));
    expect(getArchive).not.toHaveBeenCalled();
    open.mockRestore();
});

it("keeps a single selection across deep links, local toggles and deleted concepts", async () => {
    const {
        queryParamMap,
        fixture,
        host,
        getRelationship,
        resolve,
        waitForTitle,
    } = renderPage();
    await waitForTitle("Alpha");
    expect(resolve).not.toHaveBeenCalled();
    host.querySelector<HTMLButtonElement>("li button")?.click();
    fixture.detectChanges();
    expect(host.querySelector("page-concept-detail")).toBeNull();
    queryParamMap.next(convertToParamMap({ conceptId: "b" }));
    await waitForTitle("Beta");
    queryParamMap.next(convertToParamMap({ conceptId: "deleted" }));
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.querySelector("page-concept-detail")).toBeNull();
    });
    expect(getRelationship.mock.calls.map(([body]) => body.conceptId)).toEqual([
        "a",
        "b",
        "deleted",
    ]);
});

it("loads neighbors only in graph mode and returns to the root without a second detail query", async () => {
    const { fixture, host, getRelationship, resolve, waitForTitle } =
        renderPage();
    await waitForTitle("Alpha");
    host.querySelectorAll<HTMLButtonElement>("header button")[1].click();
    fixture.detectChanges();
    await vi.waitFor(() =>
        expect(resolve).toHaveBeenCalledWith({
            operation: "NEIGHBORS",
            conceptId: "a",
            cursor: undefined,
        }),
    );
    host.querySelector<HTMLButtonElement>("page-concept-graph button")?.click();
    fixture.detectChanges();
    await vi.waitFor(() =>
        expect(resolve).toHaveBeenCalledWith(
            expect.objectContaining({ operation: "ROOT" }),
        ),
    );
    expect(host.querySelector("page-concept-detail")).toBeNull();
    expect(getRelationship).toHaveBeenCalledTimes(1);
    const graph = fixture.debugElement
        .query(By.directive(TestGraph))
        .injector.get(TestGraph);
    graph.nodeSelect.emit({ entityType: "CONCEPT", id: "b" });
    await waitForTitle("Beta");
});
