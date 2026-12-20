import {
    getEdgeVelocity,
    getMarqueeBounds,
    intersectsMarquee,
    mergeMarqueeSelection,
} from "./marquee-selection";

it("normalizes every drag direction and intersects partial items and touching edges", () => {
    const bounds = { left: 10, right: 40, top: 15, bottom: 60 };
    for (const x of [10, 40]) {
        for (const y of [15, 60]) {
            expect(getMarqueeBounds({ x, y }, { x: 50 - x, y: 75 - y })).toEqual(bounds);
        }
    }
    expect(intersectsMarquee(bounds, new DOMRect(20, 20, 3, 3))).toBe(true);
    expect(intersectsMarquee(bounds, new DOMRect(0, 0, 11, 17))).toBe(true);
    expect(intersectsMarquee(bounds, new DOMRect(40, 60, 10, 20))).toBe(true);
    expect(intersectsMarquee(bounds, new DOMRect(41, 20, 10, 20))).toBe(false);
    expect(intersectsMarquee(bounds, new DOMRect(0, 61, 90, 1))).toBe(false);
});

it("recomputes toggles and additions from the original IDs including off-page selections", () => {
    const initialSet = new Set(["elsewhere", "a"]);
    const hitList = ["a", "b"];
    expect([...mergeMarqueeSelection(initialSet, hitList, "replace")]).toEqual(["a", "b"]);
    expect([...mergeMarqueeSelection(initialSet, hitList, "add")]).toEqual(["elsewhere", "a", "b"]);
    expect([...mergeMarqueeSelection(initialSet, hitList, "toggle")]).toEqual(["elsewhere", "b"]);
    expect([...mergeMarqueeSelection(initialSet, ["b"], "toggle")]).toEqual([
        "elsewhere",
        "a",
        "b",
    ]);
    expect([...initialSet]).toEqual(["elsewhere", "a"]);
});

it("accelerates towards either edge, with a neutral center even on small viewports", () => {
    expect(getEdgeVelocity(30, 60)).toBe(0);
    expect(getEdgeVelocity(0, 200)).toBeLessThan(getEdgeVelocity(20, 200));
    expect(getEdgeVelocity(20, 200)).toBeLessThan(0);
    expect(getEdgeVelocity(200, 200)).toBeGreaterThan(getEdgeVelocity(180, 200));
    expect(getEdgeVelocity(180, 200)).toBeGreaterThan(0);
});
