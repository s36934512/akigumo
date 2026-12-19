import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import type { Core, CytoscapeOptions, ElementsDefinition } from "cytoscape";
import { vi } from "vitest";

import type { RelationshipEntityReference } from "#app/entities/concept";
import { ConceptExplorerComponent } from "./concept-explorer.component";

// jsdom 沒有 Canvas。保留 Cytoscape 真實的圖資料、選取與事件，只略過繪製與物理排版。
const graph = vi.hoisted(() => ({ current: undefined as Core | undefined }));
vi.mock("cytoscape", async (importOriginal) => {
    const { default: cytoscape } = await importOriginal<{
        default: typeof import("cytoscape");
    }>();
    const createGraph = (options: CytoscapeOptions) => {
        const core = cytoscape({
            headless: true,
            elements: options.elements,
            layout: { name: "preset" },
        });
        const layout = core.layout({ name: "preset" });
        vi.spyOn(core, "layout").mockReturnValue(layout);
        graph.current = core;
        return core;
    };
    return { default: Object.assign(createGraph, { use: vi.fn() }) };
});

const concept = {
    data: { id: "CONCEPT:x", entityType: "CONCEPT", entityId: "x" },
};
const archive = {
    data: { id: "ARCHIVE:x", entityType: "ARCHIVE", entityId: "x" },
};

@Component({
    imports: [ConceptExplorerComponent],
    template: `
        <widget-concept-explorer [elements]="elements()" [selectedNode]="selected()"
            (nodeSelect)="onSelect($event)" />
    `,
})
class GraphHost {
    readonly elements = signal<ElementsDefinition>({
        nodes: [
            concept,
            archive,
            { data: { id: "invalid", entityType: "OTHER", entityId: "x" } },
            { data: { id: "missing", entityType: "ARCHIVE" } },
        ],
        edges: [],
    });
    readonly selected = signal<RelationshipEntityReference | null>({
        entityType: "CONCEPT",
        id: "x",
    });
    readonly onSelect = vi.fn<(node: RelationshipEntityReference) => void>();
}

function renderGraph() {
    const fixture = TestBed.createComponent(GraphHost);
    fixture.detectChanges();
    const core = graph.current;
    if (!core) throw new Error("Missing graph");
    return { fixture, core, host: fixture.componentInstance };
}

afterEach(() => {
    graph.current = undefined;
    vi.restoreAllMocks();
});

it("distinguishes archive taps from concept taps with the same id and ignores invalid nodes", () => {
    const { core, host } = renderGraph();
    for (const id of ["ARCHIVE:x", "invalid", "missing", "CONCEPT:x"]) {
        core.getElementById(id).emit("tap");
    }
    expect(host.onSelect.mock.calls).toEqual([
        [{ entityType: "ARCHIVE", id: "x" }],
        [{ entityType: "CONCEPT", id: "x" }],
    ]);
});

it("reapplies the selected node as graph data changes and releases the graph on destroy", () => {
    const { fixture, core, host } = renderGraph();
    const selected = () => core.nodes(":selected").map((node) => node.id());
    expect(selected()).toEqual(["CONCEPT:x"]);
    host.selected.set({ entityType: "ARCHIVE", id: "x" });
    fixture.detectChanges();
    expect(selected()).toEqual(["ARCHIVE:x"]);

    host.elements.set({ nodes: [concept], edges: [] });
    fixture.detectChanges();
    expect(selected()).toEqual([]);
    host.elements.set({ nodes: [concept, archive], edges: [] });
    fixture.detectChanges();
    expect(selected()).toEqual(["ARCHIVE:x"]);
    host.selected.set(null);
    fixture.detectChanges();
    expect(selected()).toEqual([]);

    fixture.destroy();
    expect(core.destroyed()).toBe(true);
});
