import {
    Component,
    type ElementRef,
    effect,
    input,
    viewChild,
} from "@angular/core";
import {
    PanzoomAction,
    type PanzoomInstance,
} from "@fancyapps/ui/dist/panzoom";

import { getMinimapGeometry } from "./minimap-geometry";

@Component({
    selector: "feature-archive-minimap",
    templateUrl: "./archive-minimap.component.html",
    styleUrl: "./archive-minimap.component.scss",
})
export class ArchiveMinimapComponent {
    readonly panzoom = input.required<PanzoomInstance>();
    readonly url = input.required<string>();

    private minimapDrag?: {
        pointerId: number;
        lastX: number;
        lastY: number;
    };

    private readonly minimapContainer =
        viewChild<ElementRef<HTMLDivElement>>("minimapContainer");

    private readonly minimapImage =
        viewChild<ElementRef<HTMLImageElement>>("minimapImage");

    private readonly minimapBox =
        viewChild<ElementRef<HTMLDivElement>>("minimapBox");

    constructor() {
        effect((onCleanup) => {
            const instance = this.panzoom();
            const update = () => this.updateMinimap();
            instance.on(["render", "ready"], update);
            onCleanup(() => instance.off(["render", "ready"], update));
            update();
        });
    }

    protected onMinimapPointerDown(event: PointerEvent): void {
        const miniContainer = this.minimapContainer()?.nativeElement;
        const miniBox = this.minimapBox()?.nativeElement;

        if (!miniContainer || !miniBox) {
            return;
        }

        event.preventDefault();

        const isDraggingBox = miniBox.contains(event.target as Node);

        if (isDraggingBox) {
            this.minimapDrag = {
                pointerId: event.pointerId,
                lastX: event.clientX,
                lastY: event.clientY,
            };

            miniContainer.setPointerCapture(event.pointerId);
            return;
        }

        // 點擊小地圖：將紅框中心移到點擊位置。
        const containerRect = miniContainer.getBoundingClientRect();
        const boxRect = miniBox.getBoundingClientRect();

        const clickX = event.clientX - containerRect.left;
        const clickY = event.clientY - containerRect.top;

        const boxCenterX =
            boxRect.left - containerRect.left + boxRect.width / 2;
        const boxCenterY = boxRect.top - containerRect.top + boxRect.height / 2;

        this.panByMinimapDelta(clickX - boxCenterX, clickY - boxCenterY);
    }

    protected onMinimapPointerMove(event: PointerEvent): void {
        const drag = this.minimapDrag;

        if (!drag || drag.pointerId !== event.pointerId) {
            return;
        }

        event.preventDefault();

        const deltaX = event.clientX - drag.lastX;
        const deltaY = event.clientY - drag.lastY;

        drag.lastX = event.clientX;
        drag.lastY = event.clientY;

        this.panByMinimapDelta(deltaX, deltaY);
    }

    protected onMinimapPointerUp(event: PointerEvent): void {
        if (this.minimapDrag?.pointerId !== event.pointerId) {
            return;
        }

        this.minimapDrag = undefined;

        const miniContainer = this.minimapContainer()?.nativeElement;

        if (miniContainer?.hasPointerCapture(event.pointerId)) {
            miniContainer.releasePointerCapture(event.pointerId);
        }
    }

    private getGeometry() {
        const viewport = this.panzoom().getContainer();
        const content = this.panzoom().getContent();
        const thumbnail = this.minimapContainer()?.nativeElement;
        const image = this.minimapImage()?.nativeElement;
        if (!viewport || !content || !thumbnail || !image) return null;
        return getMinimapGeometry(
            viewport.getBoundingClientRect(),
            content.getBoundingClientRect(),
            thumbnail,
            image,
        );
    }

    protected updateMinimap(): void {
        const box = this.minimapBox()?.nativeElement;
        const geometry = this.getGeometry();
        if (!box || !geometry) return;
        box.style.width = geometry.boxWidth + "px";
        box.style.height = geometry.boxHeight + "px";
        box.style.left = geometry.left + "px";
        box.style.top = geometry.top + "px";
    }

    private panByMinimapDelta(deltaX: number, deltaY: number): void {
        const geometry = this.getGeometry();
        if (!geometry) return;
        this.panzoom().execute(PanzoomAction.Move, {
            deltaX: -deltaX / geometry.scaleX,
            deltaY: -deltaY / geometry.scaleY,
        });
    }
}
