import { TestBed } from "@angular/core/testing";
import { PanzoomAction } from "@fancyapps/ui/dist/panzoom";
import { vi } from "vitest";

import { ArchiveMinimapComponent } from "./archive-minimap.component";

function createPanzoom() {
    return {
        on: vi.fn(),
        off: vi.fn(),
        execute: vi.fn(),
        getContainer: () => ({
            getBoundingClientRect: () => new DOMRect(0, 0, 400, 200),
        }),
        getContent: () => ({
            getBoundingClientRect: () => new DOMRect(0, 0, 1000, 500),
        }),
    };
}

function renderMinimap() {
    const fixture = TestBed.createComponent(ArchiveMinimapComponent);
    const panzoom = createPanzoom();
    fixture.componentRef.setInput("panzoom", panzoom);
    fixture.componentRef.setInput("url", "/thumb");
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const image = host.querySelector("img");
    const container = image?.parentElement;
    const box = container?.querySelector("div");
    if (!image || !container || !box)
        throw new Error("Missing minimap controls");
    const release = vi.fn();
    Object.assign(container, {
        setPointerCapture: vi.fn(),
        hasPointerCapture: () => true,
        releasePointerCapture: release,
    });
    Object.defineProperties(container, {
        clientWidth: { value: 100 },
        clientHeight: { value: 100 },
    });
    Object.defineProperties(image, {
        naturalWidth: { value: 1000 },
        naturalHeight: { value: 500 },
    });
    image.dispatchEvent(new Event("load"));
    const pointer = (
        target: Element,
        type: string,
        id: number,
        x: number,
        y: number,
    ) =>
        target.dispatchEvent(
            new PointerEvent(type, {
                bubbles: true,
                pointerId: id,
                clientX: x,
                clientY: y,
            }),
        );
    return { fixture, panzoom, container, box, pointer, release };
}

it("converts thumbnail clicks and captured pointer deltas to inverse content movement", () => {
    const { panzoom, container, box, pointer, release } = renderMinimap();
    // 縮圖比例為 1:10，上下各留 25px。紅框中心是 (20, 35)。
    vi.spyOn(box, "getBoundingClientRect").mockReturnValue(
        new DOMRect(0, 25, 40, 20),
    );
    pointer(container, "pointerdown", 1, 30, 30);
    pointer(box, "pointerdown", 2, 20, 30);
    pointer(container, "pointermove", 1, 30, 50);
    pointer(container, "pointerup", 1, 30, 50);
    pointer(container, "pointermove", 2, 18, 33);
    pointer(container, "pointermove", 2, 19, 32);
    pointer(container, "pointercancel", 2, 19, 32);
    pointer(container, "pointermove", 2, 24, 42);

    expect(release).toHaveBeenCalledExactlyOnceWith(2);
    expect(panzoom.execute.mock.calls).toEqual([
        [PanzoomAction.Move, { deltaX: -100, deltaY: 50 }],
        [PanzoomAction.Move, { deltaX: 20, deltaY: -30 }],
        [PanzoomAction.Move, { deltaX: -10, deltaY: 10 }],
    ]);
});

it("unsubscribes from the old viewer on replacement and the current one on destruction", () => {
    const { fixture, panzoom } = renderMinimap();
    const replacement = createPanzoom();
    fixture.componentRef.setInput("panzoom", replacement);
    fixture.detectChanges();
    expect(panzoom.off).toHaveBeenCalledExactlyOnceWith(
        ["render", "ready"],
        panzoom.on.mock.calls[0][1],
    );
    expect(replacement.off).not.toHaveBeenCalled();
    fixture.destroy();
    expect(replacement.off).toHaveBeenCalledExactlyOnceWith(
        ["render", "ready"],
        replacement.on.mock.calls[0][1],
    );
});
