export interface Point {
    x: number;
    y: number;
}

export type Bounds = Pick<DOMRect, "left" | "top" | "right" | "bottom">;
export type SelectionMode = "replace" | "add" | "toggle";

export function getMarqueeBounds(start: Point, end: Point): Bounds {
    return {
        left: Math.min(start.x, end.x),
        right: Math.max(start.x, end.x),
        top: Math.min(start.y, end.y),
        bottom: Math.max(start.y, end.y),
    };
}

export function intersectsMarquee(box: Bounds, item: Bounds): boolean {
    return (
        item.left <= box.right &&
        item.right >= box.left &&
        item.top <= box.bottom &&
        item.bottom >= box.top
    );
}

export function mergeMarqueeSelection(
    initialSet: ReadonlySet<string>,
    hitList: readonly string[],
    mode: SelectionMode,
): Set<string> {
    const resultSet = new Set(mode === "replace" ? [] : initialSet);
    for (const id of hitList) {
        if (mode === "toggle" && initialSet.has(id)) resultSet.delete(id);
        else resultSet.add(id);
    }
    return resultSet;
}

// Return pixels per second, increasing towards the nearest edge.
export function getEdgeVelocity(position: number, size: number): number {
    const margin = Math.min(40, size / 3);
    if (!margin) return 0;
    const distance = Math.max(0, Math.min(position, size - position));
    if (distance >= margin) return 0;
    return (position < size / 2 ? -1 : 1) * 960 * (1 - distance / margin);
}

export function getScrollPosition(
    current: number,
    maximum: number,
    velocity: number,
    elapsed: number,
): number {
    const step = Math.sign(velocity) * Math.ceil((Math.abs(velocity) * elapsed) / 1000);
    return Math.max(0, Math.min(maximum, current + step));
}
