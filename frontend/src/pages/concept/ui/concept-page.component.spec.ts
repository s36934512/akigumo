import { Component, input, output } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { ActivatedRoute, convertToParamMap } from "@angular/router";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { BehaviorSubject } from "rxjs";
import { vi } from "vitest";

import type { RelationshipEntityReference } from "#app/entities/concept";
import { DefaultService } from "#app/shared/api";
import { ConceptExplorerComponent } from "#app/widgets/concept-explorer";

import { ConceptDetailComponent } from "./concept-detail/concept-detail.component";
import { ConceptGraphComponent } from "./concept-graph/concept-graph.component";
import { ConceptPageComponent } from "./concept-page.component";

@Component({ selector: "widget-concept-explorer", template: "" })
class TestGraph {
    readonly elements = input.required<unknown>();
    readonly selectedNode = input<RelationshipEntityReference | null>();
    readonly nodeSelect = output<RelationshipEntityReference>();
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
            archiveList: [],
            statementList: [],
            relationshipList: [],
        }),
    );
    const group = { nodeList: [concept], pagination };
    const resolve = vi.fn(async ({ operation }: { operation: string }) =>
        operation === "ROOT"
            ? { isolated: group, keyOnly: group }
            : {
                  nodeList: [concept],
                  statementList: [],
                  pagination: { hasNextPage: false, nextCursor: null },
              },
    );
    TestBed.configureTestingModule({
        providers: [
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
                },
            },
        ],
    });
    const graphOverride = {
        remove: { imports: [ConceptExplorerComponent] },
        add: { imports: [TestGraph] },
    };
    TestBed.overrideComponent(ConceptGraphComponent, graphOverride);
    TestBed.overrideComponent(ConceptDetailComponent, graphOverride);
    const fixture = TestBed.createComponent(ConceptPageComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const waitForTitle = (title: string) =>
        vi.waitFor(() => {
            fixture.detectChanges();
            expect(host.querySelector("aside h2")?.textContent?.trim()).toBe(
                title,
            );
        });
    return {
        queryParamMap,
        fixture,
        host,
        getRelationship,
        resolve,
        waitForTitle,
    };
}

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
