import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { Tooltip } from "@openng/optimus-ui/tooltip";
import { vi } from "vitest";

import { OverflowTextDirective } from "./overflow-text.directive";

@Component({
    imports: [OverflowTextDirective],
    template: '<p [sharedOverflowText]="mode">{{ name() }}</p>',
})
class TextHost {
    mode: "marquee" | "tooltip" = "marquee";
    readonly name = signal("Archive");
}

function renderText(width = 100, mode: TextHost["mode"] = "marquee", reduced = false) {
    let resize!: () => void;
    const disconnect = vi.fn();
    vi.stubGlobal(
        "ResizeObserver",
        class {
            constructor(callback: () => void) {
                resize = callback;
            }
            observe() {}
            disconnect = disconnect;
        },
    );
    const media = Object.assign(new EventTarget(), { matches: reduced });
    vi.stubGlobal("matchMedia", () => media);
    const fixture = TestBed.createComponent(TextHost);
    fixture.componentInstance.mode = mode;
    const element: HTMLElement = fixture.nativeElement.querySelector("p");
    Object.defineProperty(element, "clientWidth", { get: () => width });
    fixture.detectChanges();
    const track = element.querySelector("span")!;
    Object.defineProperties(track, {
        scrollWidth: { get: () => (element.textContent?.length ?? 0) * 20 },
    });
    const cancel = vi.fn();
    const animate = vi.fn().mockReturnValue({ cancel });
    track.animate = animate;
    resize();
    fixture.detectChanges();
    const tooltip = fixture.debugElement.children[0].injector.get(Tooltip);
    const show = vi.spyOn(tooltip, "show").mockImplementation(() => {});
    return {
        fixture,
        element,
        cancel,
        animate,
        show,
        tooltip,
        disconnect,
        media,
        fire: (type: string) => element.dispatchEvent(new Event(type)),
        setWidth(value: number) {
            width = value;
            resize();
            fixture.detectChanges();
        },
    };
}

afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
});

describe("OverflowTextDirective", () => {
    it("keeps fitting text inactive and reacts to column width changes during hover", () => {
        const view = renderText(140);
        view.fire("mouseenter");
        expect(view.element.hasAttribute("tabindex")).toBe(false);
        expect(view.animate).not.toHaveBeenCalled();
        expect(view.show).not.toHaveBeenCalled();
        view.setWidth(100);
        expect(view.animate).toHaveBeenCalledWith(
            [
                { transform: "translateX(0px)", overflow: "visible" },
                { transform: "translateX(-40px)", overflow: "visible" },
            ],
            { delay: 400, duration: 500, fill: "forwards" },
        );
        expect(view.element.tabIndex).toBe(0);
        expect(view.show).toHaveBeenCalledOnce();
        expect(view.tooltip.getOption("tooltipLabel")).toBe("Archive");
        view.setWidth(100);
        expect(view.animate).toHaveBeenCalledOnce();
        expect(view.cancel).not.toHaveBeenCalled();
        view.setWidth(160);
        expect(view.cancel).toHaveBeenCalledOnce();
        expect(view.element.hasAttribute("tabindex")).toBe(false);
    });

    it("recalculates on text changes and resets on leave", async () => {
        const view = renderText();
        view.fire("mouseenter");
        view.fixture.componentInstance.name.set("Long name");
        view.fixture.detectChanges();
        await Promise.resolve();
        expect(view.animate).toHaveBeenLastCalledWith(
            expect.anything(),
            expect.objectContaining({ duration: 1000 }),
        );
        view.fire("mouseleave");
        expect(view.cancel).toHaveBeenCalledTimes(2);
        view.setWidth(80);
        expect(view.animate).toHaveBeenCalledTimes(2);
    });

    it("applies width and wrapping to the rendered Optimus tooltip", () => {
        const view = renderText(100, "tooltip");
        view.show.mockRestore();
        view.fire("mouseenter");
        const panel = document.querySelector<HTMLElement>('[role="tooltip"]');
        const text = panel?.querySelector<HTMLElement>('[data-pc-section="text"]');
        expect(panel?.style.width).toBe("max-content");
        expect(panel?.style.maxWidth).toContain("32rem");
        expect(text?.style.whiteSpace).toBe("normal");
        expect(text?.style.overflowWrap).toBe("anywhere");
        view.fire("mouseleave");
        expect(panel?.isConnected).toBe(false);
    });

    it("uses Optimus for tooltip mode, focus and touch", () => {
        const view = renderText(100, "tooltip");
        view.fire("mouseenter");
        view.fire("mouseleave");
        view.element.focus();
        view.element.blur();
        view.fire("touchstart");
        view.fire("touchend");
        expect(view.show).toHaveBeenCalledTimes(3);
        expect(view.animate).not.toHaveBeenCalled();
    });

    it("updates a focused tooltip on rename and keeps Escape dismissed on resize", async () => {
        const view = renderText();
        view.fire("mouseenter");
        view.element.focus();
        expect(view.cancel).toHaveBeenCalledOnce();
        expect(view.tooltip.active).toBe(true);
        view.fixture.componentInstance.name.set("Renamed archive");
        view.fixture.detectChanges();
        await Promise.resolve();
        expect(view.tooltip.getOption("tooltipLabel")).toBe("Renamed archive");
        expect(view.show).toHaveBeenCalledTimes(3);
        view.element.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        view.setWidth(80);
        expect(view.tooltip.active).toBe(false);
        view.element.blur();
        expect(view.animate).toHaveBeenCalledOnce();
    });

    it("cancels a pending animation on leave and shows a static touch alternative", () => {
        const view = renderText();
        view.fire("mouseenter");
        view.fire("mouseleave");
        expect(view.cancel).toHaveBeenCalledOnce();
        view.fire("touchstart");
        expect(view.tooltip.active).toBe(true);
        view.fire("touchcancel");
        expect(view.tooltip.active).toBe(false);
        view.setWidth(0);
        view.fire("mouseenter");
        expect(view.animate).toHaveBeenCalledOnce();
        expect(view.show).toHaveBeenCalledTimes(2);
    });

    it("stops motion when the preference changes and releases resources", () => {
        const view = renderText();
        const remove = vi.spyOn(view.media, "removeEventListener");
        const disconnect = vi.spyOn(MutationObserver.prototype, "disconnect");
        view.fire("mouseenter");
        view.media.matches = true;
        view.media.dispatchEvent(new Event("change"));
        expect(view.cancel).toHaveBeenCalledOnce();
        expect(view.show).toHaveBeenCalledTimes(2);
        view.media.matches = false;
        view.media.dispatchEvent(new Event("change"));
        view.fixture.destroy();
        expect(view.cancel).toHaveBeenCalledTimes(2);
        expect(view.disconnect).toHaveBeenCalledOnce();
        expect(disconnect).toHaveBeenCalled();
        expect(remove).toHaveBeenCalled();
        view.fire("mouseenter");
        expect(view.animate).toHaveBeenCalledTimes(2);
    });
});
