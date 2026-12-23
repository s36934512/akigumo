import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";

import { SelectionStore } from "#app/shared/model/selection-store";
import { MarqueeSelectionDirective } from "./marquee-selection.directive";

@Component({
    imports: [MarqueeSelectionDirective],
    template: `
        <div
            sharedMarqueeSelection
            [sharedMarqueeDisabled]="disabled()"
            (marqueeEdge)="edge($event)"
        >
            <button>More</button>
            <section data-marquee-id="a"><span>Item</span></section>
            <section data-marquee-id="b"></section>
        </div>
    `,
})
class MarqueeHost {
    readonly disabled = signal(false);
    readonly edge = vi.fn();
}

function renderMarquee() {
    TestBed.configureTestingModule({ providers: [SelectionStore] });
    const fixture = TestBed.createComponent(MarqueeHost);
    fixture.detectChanges();
    const store = TestBed.inject(SelectionStore);
    const host: HTMLElement = fixture.nativeElement.querySelector("div");
    const release = vi.fn();
    const capture = vi.fn();
    Object.assign(host, {
        getBoundingClientRect: () => new DOMRect(10, 20, 212, 200),
        setPointerCapture: capture,
        hasPointerCapture: () => capture.mock.calls.length > 0,
        releasePointerCapture: release,
    });
    Object.defineProperties(host, {
        clientWidth: { value: 200 },
        clientHeight: { value: 200 },
        scrollHeight: { value: 400 },
        scrollWidth: { value: 200 },
    });
    const [first, second] = host.querySelectorAll("section");
    const measure = vi
        .spyOn(first, "getBoundingClientRect")
        .mockImplementation(() => new DOMRect(40, 60 - host.scrollTop, 50, 50));
    second.getBoundingClientRect = () => new DOMRect(40, 140 - host.scrollTop, 50, 50);
    const send = (
        type: string,
        x: number,
        y: number,
        init: PointerEventInit = {},
        target: EventTarget = host,
    ) =>
        target.dispatchEvent(
            new PointerEvent(type, {
                pointerType: "mouse",
                pointerId: 1,
                clientX: x,
                clientY: y,
                bubbles: true,
                cancelable: true,
                ...init,
            }),
        );
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
    const tick = () => vi.advanceTimersToNextFrame();
    const box = () => host.querySelector<HTMLElement>(".marquee-selection");
    return { fixture, store, host, first, second, send, measure, tick, box, release, capture };
}

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

it("coalesces pointer movement, reverses across the origin and commits the final position before the next frame", () => {
    const { send, store, tick, box, measure, host, release, first } = renderMarquee();
    send("pointerdown", 120, 120);
    send("pointermove", 118, 119);
    expect(box()).toBeNull();
    send("pointermove", 85, 160);
    send("pointermove", 55, 70);
    expect(measure).not.toHaveBeenCalled();
    tick();
    expect(measure).toHaveBeenCalledTimes(1);
    expect(store.selectedIdList()).toEqual(["a"]);
    expect(box()?.style.left).toBe("45px");
    expect(box()?.style.height).toBe("50px");
    const selectedSet = store.selectedIdSet();
    send("pointermove", 54, 70);
    tick();
    expect(store.selectedIdSet()).toBe(selectedSet);
    expect(measure).toHaveBeenCalledTimes(1);
    send("pointerup", 55, 160);
    expect(store.selectedIdList()).toEqual(["b"]);
    expect(release).toHaveBeenCalledWith(1);
    expect(box()).toBeNull();

    const click = vi.fn();
    host.addEventListener("click", click);
    first.dispatchEvent(new MouseEvent("click", { bubbles: true, detail: 1 }));
    expect(click).not.toHaveBeenCalled();
    first.click();
    expect(click).toHaveBeenCalledOnce();
});

it("ignores items, controls, non-primary buttons, touch, scrollbar, unrelated pointers and disabled gestures", () => {
    const { fixture, host, send, box, capture, first } = renderMarquee();
    for (const target of [host.querySelector("span")!, host.querySelector("button")!]) {
        expect(send("pointerdown", 50, 60, {}, target)).toBe(true);
    }
    for (const init of [{ button: 1 }, { button: 2 }, { pointerType: "touch" }]) {
        expect(send("pointerdown", 120, 120, init)).toBe(true);
    }
    expect(send("pointerdown", 215, 120)).toBe(true);
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    expect(send("pointerdown", 120, 120)).toBe(true);
    fixture.componentInstance.disabled.set(false);
    fixture.detectChanges();
    send("pointerdown", 120, 120);
    send("pointermove", 50, 60, { pointerId: 2 });
    send("pointerup", 120, 120);
    expect(capture).not.toHaveBeenCalled();
    expect(box()).toBeNull();
    const click = vi.fn();
    first.addEventListener("click", click);
    first.click();
    expect(click).toHaveBeenCalledOnce();
});

it.each(["escape", "contextmenu", "pointercancel", "lostpointercapture", "blur", "disabled", "destroy"])(
    "restores the snapshot and stops pending work on %s",
    (reason) => {
        const { host, fixture, send, box, store, tick, release } = renderMarquee();
        store.setSelected(["off-page", "a"]);
        send("pointerdown", 120, 120, { ctrlKey: true });
        send("pointermove", 50, 65);
        tick();
        expect(store.selectedIdList()).toEqual(["off-page"]);
        send("pointermove", 50, 220);
        if (reason === "escape")
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        else if (reason === "contextmenu")
            host.dispatchEvent(new MouseEvent("contextmenu", { button: 2, bubbles: true }));
        else if (reason === "destroy") fixture.destroy();
        else if (reason === "disabled") {
            fixture.componentInstance.disabled.set(true);
            fixture.detectChanges();
        } else if (reason === "blur") window.dispatchEvent(new Event("blur"));
        else send(reason, 50, 220);
        send("pointermove", 50, 220, {}, document);
        tick();
        expect(release).toHaveBeenCalledOnce();
        expect(box()).toBeNull();
        expect(host.scrollTop).toBe(0);
        expect(store.selectedIdList()).toEqual(["off-page", "a"]);
    },
);

it("keeps scrolling at a stationary pointer and reverses without losing the content origin", () => {
    const { host, send, tick, store, fixture } = renderMarquee();
    store.select("off-page");
    send("pointerdown", 120, 30, { shiftKey: true });
    send("pointermove", 50, 230);
    tick();
    const firstTop = host.scrollTop;
    expect(firstTop).toBeGreaterThan(0);
    tick();
    expect(host.scrollTop).toBeGreaterThan(firstTop);
    for (let index = 0; index < 18; index++) tick();
    expect(host.scrollTop).toBe(200);
    expect(fixture.componentInstance.edge).toHaveBeenCalledExactlyOnceWith("bottom");
    expect(store.selectedIdList()).toEqual(["off-page", "a", "b"]);
    send("pointermove", 50, 0);
    tick();
    expect(host.scrollTop).toBeLessThan(200);
    for (let index = 0; index < 18; index++) tick();
    expect(store.selectedIdList()).toEqual(["off-page"]);
    send("pointerup", 50, 0);
});

it("remeasures new DOM while retaining evicted bounds and allows shrinking back across pages", async () => {
    const { host, send, tick, store, first, second } = renderMarquee();
    send("pointerdown", 120, 30);
    send("pointermove", 50, 176);
    tick();
    expect(store.selectedIdList()).toEqual(["a", "b"]);
    first.remove();
    second.getBoundingClientRect = () => new DOMRect(40, 60, 50, 50);
    const third = document.createElement("section");
    third.dataset["marqueeId"] = "c";
    third.getBoundingClientRect = () => new DOMRect(40, 140, 50, 50);
    host.append(third);
    await Promise.resolve();
    tick();
    expect(store.selectedIdList()).toEqual(["a", "b", "c"]);
    send("pointermove", 50, 75);
    tick();
    expect(store.selectedIdList()).toEqual(["a", "b"]);
    send("pointerup", 110, 75);
    expect(store.selectedIdList()).toEqual([]);
});
