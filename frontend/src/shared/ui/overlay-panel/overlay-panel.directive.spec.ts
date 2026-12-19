import { OverlayContainer } from "@angular/cdk/overlay";
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";

import { OverlayCoordinatorService } from "./overlay-coordinator.service";
import { OverlayPanelDirective } from "./overlay-panel.directive";

@Component({
    imports: [OverlayPanelDirective],
    providers: [OverlayCoordinatorService],
    template: `
        @for (name of ["A", "B"]; track name) {
            <button sharedOverlayPanelDirective [sharedOverlayPanel]="panel"
                [sharedOverlayPanelDirectiveDisabled]="disabled()"
                (opened)="eventList.push('open ' + name)"
                (closed)="eventList.push('close ' + name)">{{ name }}</button>
            <ng-template #panel><span>{{ name }}</span></ng-template>
        }
    `,
})
class OverlayHost {
    readonly disabled = signal(false);
    readonly eventList: string[] = [];
}

function renderOverlay() {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const fixture = TestBed.createComponent(OverlayHost);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const container = TestBed.inject(OverlayContainer).getContainerElement();
    const [first, second] = host.querySelectorAll("button");
    const advance = (ms: number) => {
        vi.advanceTimersByTime(ms);
        fixture.detectChanges();
    };
    return {
        fixture,
        first,
        second,
        container,
        advance,
        eventList: fixture.componentInstance.eventList,
    };
}

function hover(target: Element, type: "mouseenter" | "mouseleave") {
    target.dispatchEvent(new MouseEvent(type));
}

afterEach(() => vi.useRealTimers());

it("cancels brief hovers and keeps the portal open when the pointer enters it during the close delay", () => {
    const { first, advance, container, eventList } = renderOverlay();
    hover(first, "mouseenter");
    advance(799);
    hover(first, "mouseleave");
    advance(800);
    expect(eventList).toEqual([]);

    hover(first, "mouseenter");
    advance(800);
    expect(container.textContent?.trim()).toBe("A");
    // 從卡片移到浮層時有一小段空隙，不能提前關閉。
    hover(first, "mouseleave");
    advance(199);
    const pane = container.querySelector("shared-overlay-panel")?.parentElement;
    if (!pane) throw new Error("Missing overlay pane");
    hover(pane, "mouseenter");
    advance(200);
    expect(eventList).toEqual(["open A"]);

    hover(pane, "mouseleave");
    advance(200);
    expect(eventList).toEqual(["open A", "close A"]);
    expect(container.textContent).toBe("");
});

it("keeps only one active panel and cancels pending or open panels when disabled", () => {
    const { fixture, first, second, container, advance, eventList } =
        renderOverlay();
    hover(first, "mouseenter");
    advance(800);
    hover(second, "mouseenter");
    advance(800);
    expect(eventList).toEqual(["open A", "close A", "open B"]);
    expect(container.textContent?.trim()).toBe("B");

    hover(first, "mouseenter");
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    hover(second, "mouseenter");
    advance(800);
    expect(eventList).toEqual(["open A", "close A", "open B", "close B"]);
    expect(container.textContent).toBe("");
});

it("disposes an open portal and stops a pending hover when its host is destroyed", () => {
    const { fixture, first, second, container, advance, eventList } =
        renderOverlay();
    hover(first, "mouseenter");
    advance(800);
    hover(second, "mouseenter");
    fixture.destroy();
    vi.advanceTimersByTime(800);
    expect(container.textContent).toBe("");
    expect(eventList).toEqual(["open A"]);
});
