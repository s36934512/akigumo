import {
    afterNextRender,
    Component,
    DestroyRef,
    type ElementRef,
    effect,
    inject,
    input,
    output,
    untracked,
    viewChild,
} from "@angular/core";
import { Button } from "@openng/optimus-ui/button";
import { Tooltip } from "@openng/optimus-ui/tooltip";
import cytoscape, { type ElementsDefinition } from "cytoscape";
import cola from "cytoscape-cola";

import type { RelationshipEntityReference } from "#app/entities/concept";

import { conceptGraphStyle } from "./concept-graph.style";

cytoscape.use(cola);

@Component({
    selector: "widget-concept-explorer",
    templateUrl: "./concept-explorer.component.html",
    styleUrl: "./concept-explorer.component.scss",
    imports: [Button, Tooltip],
})
export class ConceptExplorerComponent {
    // null 表示下一份資料仍在載入，保留目前節點供比對。
    readonly elements = input<ElementsDefinition | null>(null);

    private readonly destroyRef = inject(DestroyRef);
    private readonly cyCanvas =
        viewChild.required<ElementRef<HTMLDivElement>>("cyCanvas");

    protected readonly nodeSelect = output<RelationshipEntityReference>();
    protected readonly nodeDoubleClick = output<RelationshipEntityReference>();
    protected readonly nodeMiddleClick = output<RelationshipEntityReference>();

    readonly selectedNode = input<RelationshipEntityReference | null>(null);

    private cy?: cytoscape.Core;
    private pendingArchive?: {
        id: string;
        timer: ReturnType<typeof setTimeout>;
    };

    constructor() {
        afterNextRender(() => {
            this.cy = cytoscape({
                container: this.cyCanvas().nativeElement,
                elements: this.elements() ?? [],
                style: conceptGraphStyle,
                layout: {
                    name: "cola",
                },
            });

            this.bindEvents();
            this.syncSelection();

            this.destroyRef.onDestroy(() => {
                this.cancelPendingSelection();
                this.cy?.destroy();
                this.cy = undefined;
            });
        });

        effect(() => {
            const elements = this.elements();

            if (!this.cy || !elements) return;

            this.updateGraph(this.cy, elements);
            untracked(() => this.syncSelection());
        });

        effect(() => {
            this.selectedNode();

            if (!this.cy) {
                return;
            }

            this.syncSelection();
        });
    }

    private updateGraph(
        cy: cytoscape.Core,
        elements: ElementsDefinition,
    ): void {
        const previousNodeList = cy.nodes();
        // 依 ID 套用差異，已存在的節點沿用拖曳後的位置。
        cy.json({ elements: [...elements.nodes, ...elements.edges] });
        const nodeList = cy.nodes();
        const retainedNodeList = nodeList.intersection(previousNodeList);
        if (retainedNodeList.length === nodeList.length) return;

        const fixedNodeList = retainedNodeList.filter(":unlocked");
        fixedNodeList.lock();
        const layoutOptions = {
            name: "cola",
            animate: true,
            fit: retainedNodeList.empty(),
            centerGraph: retainedNodeList.empty(),
            padding: 40,
        };
        const layout = cy.layout(layoutOptions);
        layout.one("layoutstop", () => fixedNodeList.unlock());
        layout.run();
    }

    private getNodeReference(
        node: cytoscape.NodeSingular,
    ): RelationshipEntityReference | null {
        const entityType = node.data("entityType");
        const id = node.data("entityId");
        if (
            (entityType !== "CONCEPT" && entityType !== "ARCHIVE") ||
            typeof id !== "string" ||
            !id
        ) {
            return null;
        }
        return { entityType, id };
    }

    private bindEvents(): void {
        // Cytoscape 判定 dbltap 時只看時間，快速點擊不同節點也會觸發。
        this.cy?.on("tap", (event) => {
            const node =
                event.target === this.cy || !event.target.isNode()
                    ? null
                    : this.getNodeReference(event.target);
            const previousId = this.pendingArchive?.id;
            this.cancelPendingSelection();
            if (!node) return;
            if (node.entityType === "CONCEPT") {
                this.nodeSelect.emit(node);
            } else if (previousId === node.id) {
                this.nodeDoubleClick.emit(node);
            } else {
                this.pendingArchive = {
                    id: node.id,
                    timer: setTimeout(() => {
                        this.pendingArchive = undefined;
                        this.nodeSelect.emit(node);
                    }, 250),
                };
            }
        });
    }

    private cancelPendingSelection(): void {
        clearTimeout(this.pendingArchive?.timer);
        this.pendingArchive = undefined;
    }

    protected onAuxClick(event: MouseEvent): void {
        if (!this.cy || event.button !== 1) return;

        // Cytoscape 不會為中鍵送出 tap，以渲染後的座標判斷圓形節點。
        const canvas = this.cyCanvas().nativeElement;
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        for (const node of this.cy.nodes()) {
            const center = node.renderedPosition();
            if (
                Math.hypot(x - center.x, y - center.y) >
                node.renderedWidth() / 2
            )
                continue;
            const reference = this.getNodeReference(node);
            if (reference?.entityType === "ARCHIVE") {
                event.preventDefault();
                this.cancelPendingSelection();
                this.nodeMiddleClick.emit(reference);
            }
            return;
        }
    }

    private syncSelection(): void {
        if (!this.cy) {
            return;
        }

        this.cancelPendingSelection();
        this.cy.nodes().unselect();

        const selectedNode = this.selectedNode();

        if (!selectedNode) {
            return;
        }

        const nodeId = `${selectedNode.entityType}:${selectedNode.id}`;
        const node = this.cy.getElementById(nodeId);

        if (node.length > 0) {
            node.select();
        }
    }

    zoomIn(): void {
        if (this.cy) {
            this.cy.zoom(this.cy.zoom() * 1.2);
        }
    }

    zoomOut(): void {
        if (this.cy) {
            this.cy.zoom(this.cy.zoom() / 1.2);
        }
    }

    fitGraph(): void {
        this.cy?.fit(undefined, 40);
    }

    resetGraph(): void {
        this.cy?.reset();
    }
}
