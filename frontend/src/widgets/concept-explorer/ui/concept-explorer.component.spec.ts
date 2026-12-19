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
        const createLayout = core.layout.bind(core);
        vi.spyOn(core, "layout").mockImplementation((options) =>
            createLayout({
                name: "preset",
                fit: "fit" in options ? options.fit : true,
            }),
        );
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
            (nodeSelect)="onSelect($event)"
            (nodeDoubleClick)="onDoubleClick($event)"
            (nodeMiddleClick)="onMiddleClick($event)" />
    `,
})
class GraphHost {
    readonly elements = signal<ElementsDefinition | null>({
        nodes: [
            concept,
            archive,
            { data: { id: "ARCHIVE:y", entityType: "ARCHIVE", entityId: "y" } },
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
    readonly onDoubleClick =
        vi.fn<(node: RelationshipEntityReference) => void>();
    readonly onMiddleClick =
        vi.fn<(node: RelationshipEntityReference) => void>();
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
    vi.useRealTimers();
    vi.restoreAllMocks();
});

it("distinguishes archive taps from concept taps with the same id and ignores invalid nodes", () => {
    const { core, host } = renderGraph();
    vi.useFakeTimers();
    core.getElementById("ARCHIVE:x").emit("tap");
    vi.advanceTimersByTime(300);
    for (const id of ["invalid", "missing", "CONCEPT:x"]) {
        core.getElementById(id).emit("tap");
    }
    expect(host.onSelect.mock.calls).toEqual([
        [{ entityType: "ARCHIVE", id: "x" }],
        [{ entityType: "CONCEPT", id: "x" }],
    ]);
});

it("only opens a double-tapped Archive, never two different nodes, and cancels pending selection on destroy", () => {
    const { core, fixture, host } = renderGraph();
    vi.useFakeTimers();
    const first = core.getElementById("ARCHIVE:x");
    const second = core.getElementById("ARCHIVE:y");
    first.emit("tap");
    first.emit("tap");
    first.emit("dbltap");
    vi.advanceTimersByTime(300);
    expect(host.onDoubleClick).toHaveBeenCalledExactlyOnceWith({
        entityType: "ARCHIVE",
        id: "x",
    });
    expect(host.onSelect).not.toHaveBeenCalled();

    first.emit("tap");
    second.emit("tap");
    second.emit("dbltap");
    vi.advanceTimersByTime(300);
    expect(host.onSelect).toHaveBeenCalledExactlyOnceWith({
        entityType: "ARCHIVE",
        id: "y",
    });
    const conceptNode = core.getElementById("CONCEPT:x");
    conceptNode.emit("tap");
    conceptNode.emit("tap");
    expect(host.onSelect).toHaveBeenCalledTimes(3);
    expect(host.onDoubleClick).toHaveBeenCalledOnce();
    first.emit("tap");
    host.selected.set(null);
    fixture.detectChanges();
    vi.advanceTimersByTime(300);
    expect(host.onSelect).toHaveBeenCalledTimes(3);
    first.emit("tap");
    fixture.destroy();
    vi.advanceTimersByTime(300);
    expect(host.onSelect).toHaveBeenCalledTimes(3);
});

it("opens only the Archive under the middle button after zooming and panning", () => {
    const { core, fixture, host } = renderGraph();
    const canvas: HTMLElement = fixture.nativeElement.querySelector(
        "widget-concept-explorer > div > div",
    );
    vi.spyOn(canvas, "getBoundingClientRect").mockReturnValue(
        new DOMRect(100, 80, 400, 300),
    );
    core.getElementById("ARCHIVE:x").position({ x: 20, y: 30 });
    core.zoom(2);
    core.pan({ x: 15, y: 5 });
    const click = (button: number, clientX: number, clientY: number) =>
        canvas.dispatchEvent(
            new MouseEvent("auxclick", {
                button,
                clientX,
                clientY,
                cancelable: true,
            }),
        );
    expect(click(2, 155, 145)).toBe(true);
    expect(click(1, 115, 85)).toBe(true);
    expect(click(1, 300, 200)).toBe(true);
    expect(click(1, 155, 145)).toBe(false);
    expect(host.onMiddleClick).toHaveBeenCalledExactlyOnceWith({
        entityType: "ARCHIVE",
        id: "x",
    });
    expect(host.onSelect).not.toHaveBeenCalled();
});

it("keeps the graph, viewport and dragged positions across panel selections and close", () => {
    const { core, fixture, host } = renderGraph();
    const node = core.getElementById("ARCHIVE:x");
    node.position({ x: 124, y: 73 });
    core.zoom(1.8);
    core.pan({ x: 12, y: -42 });
    for (const entityType of ["ARCHIVE", "CONCEPT", null] as const) {
        host.selected.set(entityType ? { entityType, id: "x" } : null);
        fixture.detectChanges();
        expect(graph.current).toBe(core);
        expect(core.layout).not.toHaveBeenCalled();
        expect(core.zoom()).toBe(1.8);
        expect(core.pan()).toEqual({ x: 12, y: -42 });
        expect(core.getElementById("ARCHIVE:x").position()).toEqual({
            x: 124,
            y: 73,
        });
    }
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

it("retains common nodes and the viewport while loading and adding graph data", () => {
    const { fixture, core, host } = renderGraph();
    const existing = core.getElementById("ARCHIVE:x");
    existing.position({ x: 12, y: 40 });
    core.zoom(2);
    core.pan({ x: 30, y: -23 });
    host.elements.set(null);
    fixture.detectChanges();
    expect(existing.removed()).toBe(false);
    host.elements.set({
        nodes: [
            archive,
            concept,
            {
                data: {
                    id: "CONCEPT:new",
                    entityType: "CONCEPT",
                    entityId: "new",
                },
            },
        ],
        edges: [],
    });
    fixture.detectChanges();
    expect(existing.removed()).toBe(false);
    expect(existing.locked()).toBe(false);
    expect(existing.position()).toEqual({ x: 12, y: 40 });
    expect(core.getElementById("CONCEPT:new").length).toBe(1);
    expect(core.getElementById("ARCHIVE:y").length).toBe(0);
    expect(core.layout).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ fit: false }),
    );
    expect(core.zoom()).toBe(2);
    expect(core.pan()).toEqual({ x: 30, y: -23 });
});
