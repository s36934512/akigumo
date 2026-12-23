import {
    DestroyRef,
    Directive,
    ElementRef,
    effect,
    inject,
    input,
    output,
    signal,
} from "@angular/core";

import { InteractionService } from "#app/shared/model/interaction";
import { SelectionStore } from "#app/shared/model/selection-store";

import {
    type Bounds,
    getEdgeVelocity,
    getMarqueeBounds,
    getScrollPosition,
    intersectsMarquee,
    mergeMarqueeSelection,
    type Point,
    type SelectionMode,
} from "./marquee-selection";

const itemSelector = "[data-marquee-id]";
const excludedSelector = [
    itemSelector,
    "button",
    "a",
    "input",
    "select",
    "textarea",
    "label",
    "summary",
    "[contenteditable]",
    "[role=button]",
    "[draggable=true]",
    "[data-marquee-ignore]",
].join(",");

interface Gesture {
    pointerId: number;
    start: Point;
    pointer: Point;
    mode: SelectionMode;
    initialSet: ReadonlySet<string>;
    controller: AbortController;
    // A sliding page window can remove items above or below the pointer.
    // Keep measured bounds in the coordinate system of the original window.
    boundsMap: Map<string, Bounds>;
    offsetY: number;
    dirty: boolean;
    frame?: number;
    timestamp?: number;
    edge?: "top" | "bottom";
    box?: HTMLElement;
}

@Directive({
    selector: "[sharedMarqueeSelection]",
    exportAs: "sharedMarqueeSelection",
    host: { "(pointerdown)": "onPointerDown($event)" },
})
export class MarqueeSelectionDirective {
    private readonly host: HTMLElement = inject(ElementRef).nativeElement;
    private readonly store = inject(SelectionStore);
    private readonly interaction = inject(InteractionService);

    readonly disabled = input(false, { alias: "sharedMarqueeDisabled" });
    readonly marqueeEdge = output<"top" | "bottom">();
    readonly active = signal(false);

    private gesture?: Gesture;
    private clearClickGuard?: () => void;

    constructor() {
        effect(() => {
            if (this.disabled()) this.cancel();
        });
        inject(DestroyRef).onDestroy(() => {
            this.cancel();
            this.clearClickGuard?.();
        });
    }

    protected onPointerDown(event: PointerEvent): void {
        if (
            this.gesture ||
            this.disabled() ||
            event.defaultPrevented ||
            event.pointerType !== "mouse" ||
            event.button !== 0 ||
            !(event.target instanceof Element) ||
            event.target.closest(excludedSelector)
        )
            return;

        const host = this.host;
        const rect = host.getBoundingClientRect();
        const x = event.clientX - rect.left - host.clientLeft;
        const y = event.clientY - rect.top - host.clientTop;
        // Leave native scrollbar gestures alone.
        if (x < 0 || y < 0 || x >= host.clientWidth || y >= host.clientHeight)
            return;

        event.preventDefault();
        const origin = { x: event.clientX, y: event.clientY };
        const gesture: Gesture = {
            pointer: origin,
            pointerId: event.pointerId,
            start: { x: x + host.scrollLeft, y: y + host.scrollTop },
            mode:
                event.ctrlKey || event.metaKey
                    ? "toggle"
                    : event.shiftKey
                      ? "add"
                      : "replace",
            initialSet: this.store.selectedIdSet(),
            controller: new AbortController(),
            boundsMap: new Map(),
            offsetY: 0,
            dirty: true,
        };
        this.gesture = gesture;
        const options = { signal: gesture.controller.signal, capture: true };
        const doc = host.ownerDocument;
        doc.addEventListener(
            "pointermove",
            (move) => {
                if (move.pointerId !== gesture.pointerId) return;
                gesture.pointer = { x: move.clientX, y: move.clientY };
                if (!gesture.box) {
                    if (
                        Math.hypot(
                            move.clientX - origin.x,
                            move.clientY - origin.y,
                        ) < 5
                    )
                        return;
                    this.startMarquee(gesture);
                }
                this.scheduleFrame(gesture);
            },
            options,
        );
        doc.addEventListener(
            "pointerup",
            (up) => {
                if (up.pointerId !== gesture.pointerId) return;
                if (gesture.box) {
                    gesture.pointer = { x: up.clientX, y: up.clientY };
                    gesture.dirty = true;
                    this.updateMarquee(gesture);
                    this.guardClick();
                }
                this.endGesture(gesture);
            },
            options,
        );
        const cancelPointer = (cancel: PointerEvent) => {
            if (cancel.pointerId === gesture.pointerId) this.cancel();
        };
        doc.addEventListener("pointercancel", cancelPointer, options);
        host.addEventListener("lostpointercapture", cancelPointer, options);
        doc.defaultView?.addEventListener("blur", () => this.cancel(), options);
        const release = this.interaction.register({
            kind: "dragging",
            handlers: { CANCEL_CURRENT_ACTION: () => this.cancel() },
        });
        gesture.controller.signal.addEventListener("abort", release);
    }

    private startMarquee(gesture: Gesture): void {
        const host = this.host;
        host.setPointerCapture?.(gesture.pointerId);
        const box = host.ownerDocument.createElement("div");
        box.setAttribute("aria-hidden", "true");
        box.className = "marquee-selection";
        box.style.cssText =
            "position:absolute;pointer-events:none;z-index:9;box-sizing:border-box;" +
            "background:rgb(59 178 191 / 20%);box-shadow:inset 0 0 0 1px #3bb2bf";
        gesture.box = box;
        host.append(box);
        this.active.set(true);

        const invalidate = () => {
            gesture.dirty = true;
            this.scheduleFrame(gesture);
        };
        const mutation = new MutationObserver((recordList) => {
            // Selection indicators and lazy images inside items don't change
            // the set of targets. ResizeObserver handles layout changes.
            if (
                recordList.some(
                    (record) =>
                        record.type === "attributes" ||
                        !(
                            record.target instanceof Element &&
                            record.target.closest(itemSelector)
                        ),
                )
            ) {
                gesture.edge = undefined;
                invalidate();
            }
        });
        mutation.observe(host, {
            childList: true,
            subtree: true,
            attributeFilter: ["data-marquee-id"],
        });
        const resize =
            typeof ResizeObserver === "undefined"
                ? undefined
                : new ResizeObserver(invalidate);
        resize?.observe(host);
        for (const child of host.children) {
            if (child !== box) resize?.observe(child);
        }
        const { signal } = gesture.controller;
        host.addEventListener("scroll", () => this.scheduleFrame(gesture), {
            signal,
        });
        signal.addEventListener("abort", () => {
            mutation.disconnect();
            resize?.disconnect();
        });
    }

    private scheduleFrame(gesture: Gesture): void {
        if (gesture.frame !== undefined || this.gesture !== gesture) return;
        gesture.frame = requestAnimationFrame((time) => {
            gesture.frame = undefined;
            this.updateMarquee(gesture, time);
        });
    }

    private updateMarquee(gesture: Gesture, time?: number): void {
        const host = this.host;
        const box = gesture.box;
        if (!box) return;
        const rect = host.getBoundingClientRect();
        const left = rect.left + host.clientLeft;
        const top = rect.top + host.clientTop;
        const width = host.clientWidth;
        const height = host.clientHeight;
        const x = Math.max(0, Math.min(width, gesture.pointer.x - left));
        const y = Math.max(0, Math.min(height, gesture.pointer.y - top));

        if (gesture.dirty) this.measureItems(gesture, left, top);
        if (time !== undefined) this.scrollAtEdge(gesture, time, x, y);

        const scrollY = host.scrollTop + gesture.offsetY;
        const bounds = getMarqueeBounds(gesture.start, {
            x: host.scrollLeft + x,
            y: scrollY + y,
        });
        this.updateSelection(gesture, bounds);

        // Clip the overlay to the viewport so it cannot expand the scroll range.
        const boxLeft = Math.max(bounds.left, host.scrollLeft);
        const boxTop = Math.max(bounds.top, scrollY);
        box.style.left = `${boxLeft}px`;
        box.style.top = `${boxTop - gesture.offsetY}px`;
        box.style.width = `${Math.min(bounds.right, host.scrollLeft + width) - boxLeft}px`;
        box.style.height = `${Math.min(bounds.bottom, scrollY + height) - boxTop}px`;
    }

    private scrollAtEdge(
        gesture: Gesture,
        time: number,
        x: number,
        y: number,
    ): void {
        const host = this.host;
        const elapsed =
            gesture.timestamp === undefined
                ? 16
                : Math.min(32, time - gesture.timestamp);
        gesture.timestamp = time;
        const dx = getEdgeVelocity(x, host.clientWidth);
        const dy = getEdgeVelocity(y, host.clientHeight);
        const beforeX = host.scrollLeft;
        const beforeY = host.scrollTop;
        if (dx)
            host.scrollLeft = getScrollPosition(
                beforeX,
                host.scrollWidth - host.clientWidth,
                dx,
                elapsed,
            );
        if (dy)
            host.scrollTop = getScrollPosition(
                beforeY,
                host.scrollHeight - host.clientHeight,
                dy,
                elapsed,
            );
        if (host.scrollLeft !== beforeX || host.scrollTop !== beforeY)
            this.scheduleFrame(gesture);

        // A stationary pointer at a boundary may not produce a native scroll event.
        const edge =
            dy && host.scrollTop === beforeY
                ? dy < 0
                    ? "top"
                    : "bottom"
                : undefined;
        if (edge && edge !== gesture.edge) this.marqueeEdge.emit(edge);
        gesture.edge = edge;
    }

    private updateSelection(gesture: Gesture, bounds: Bounds): void {
        const hitList: string[] = [];
        for (const [id, item] of gesture.boundsMap) {
            if (intersectsMarquee(bounds, item)) hitList.push(id);
        }
        const nextSet = mergeMarqueeSelection(
            gesture.initialSet,
            hitList,
            gesture.mode,
        );
        const currentSet = this.store.selectedIdSet();
        if (
            nextSet.size === currentSet.size &&
            [...nextSet].every((id) => currentSet.has(id))
        )
            return;
        this.store.setSelected([...nextSet]);
    }

    private measureItems(gesture: Gesture, left: number, top: number): void {
        const host = this.host;
        const x = host.scrollLeft - left;
        const y = host.scrollTop - top;
        const itemList = Array.from(
            host.querySelectorAll<HTMLElement>(itemSelector),
            (item) => ({
                id: item.dataset["marqueeId"]!,
                rect: item.getBoundingClientRect(),
            }),
        );
        // Rebase on a retained row when pages are prepended or evicted.
        const anchor = itemList.find((item) => gesture.boundsMap.has(item.id));
        if (anchor) {
            gesture.offsetY =
                gesture.boundsMap.get(anchor.id)!.top - (anchor.rect.top + y);
        }
        for (const { id, rect } of itemList) {
            if (!rect.width || !rect.height) continue;
            gesture.boundsMap.set(id, {
                left: x + rect.left,
                right: x + rect.right,
                top: y + gesture.offsetY + rect.top,
                bottom: y + gesture.offsetY + rect.bottom,
            });
        }
        gesture.dirty = false;
    }

    private guardClick(): void {
        this.clearClickGuard?.();
        const suppress = (event: MouseEvent) => {
            // Keyboard activation and programmatic clicks have no mouse click count.
            if (event.button !== 0 || event.detail === 0) return;
            event.preventDefault();
            event.stopImmediatePropagation();
        };
        const clear = () => {
            clearTimeout(timer);
            this.host.removeEventListener("click", suppress, true);
            this.host.removeEventListener("dblclick", suppress, true);
            this.clearClickGuard = undefined;
        };
        const timer = setTimeout(clear, 0);
        this.host.addEventListener("click", suppress, true);
        this.host.addEventListener("dblclick", suppress, true);
        this.clearClickGuard = clear;
    }

    cancel(): void {
        const gesture = this.gesture;
        if (!gesture) return;
        if (gesture.box) this.store.setSelected([...gesture.initialSet]);
        this.endGesture(gesture);
    }

    private endGesture(gesture: Gesture): void {
        this.gesture = undefined;
        gesture.controller.abort();
        if (gesture.frame !== undefined) cancelAnimationFrame(gesture.frame);
        if (this.host.hasPointerCapture?.(gesture.pointerId)) {
            this.host.releasePointerCapture(gesture.pointerId);
        }
        gesture.box?.remove();
        this.active.set(false);
    }
}
