import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { ActivityApi } from "../api/activity.api";
import { ArchiveImpressionDirective } from "./archive-impression.directive";

@Component({
    imports: [ArchiveImpressionDirective],
    template: `<div
        [archiveImpression]="id()"
        impressionSource="EXPLORER"
        [impressionContext]="context()"
    ></div>`,
})
class Host {
    readonly id = signal("a");
    readonly context = signal("root");
}

afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

it("requires continuous visible time, ignores prefetch, batches and deduplicates recycled elements", () => {
    vi.useFakeTimers();
    let observeRatio: (ratio: number) => void = () => {
        throw Error("not observed");
    };
    vi.stubGlobal(
        "IntersectionObserver",
        class {
            constructor(
                private readonly notify: (
                    list: { isIntersecting: boolean; intersectionRatio: number }[],
                ) => void,
            ) {}
            observe() {
                observeRatio = (ratio) =>
                    this.notify([{ isIntersecting: ratio > 0, intersectionRatio: ratio }]);
            }
            disconnect() {}
        },
    );
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    const record = vi.fn(async () => ({ count: 2 }));
    TestBed.configureTestingModule({ providers: [{ provide: ActivityApi, useValue: { record } }] });
    const fixture = TestBed.createComponent(Host);
    fixture.detectChanges();
    vi.advanceTimersByTime(3000);
    expect(record).not.toHaveBeenCalled();
    observeRatio(0.49);
    vi.advanceTimersByTime(2000);
    observeRatio(0.5);
    vi.advanceTimersByTime(999);
    observeRatio(0.1);
    vi.advanceTimersByTime(2000);
    expect(record).not.toHaveBeenCalled();
    observeRatio(1);
    vi.advanceTimersByTime(900);
    hidden.mockReturnValue(true);
    document.dispatchEvent(new Event("visibilitychange"));
    fixture.detectChanges();
    vi.advanceTimersByTime(2000);
    expect(record).not.toHaveBeenCalled();
    hidden.mockReturnValue(false);
    document.dispatchEvent(new Event("visibilitychange"));
    fixture.detectChanges();
    observeRatio(0.5);
    vi.advanceTimersByTime(1000);
    fixture.componentInstance.id.set("b");
    fixture.detectChanges();
    observeRatio(1);
    vi.advanceTimersByTime(400);
    fixture.componentInstance.id.set("a");
    fixture.detectChanges();
    observeRatio(1);
    vi.advanceTimersByTime(2000);
    expect(record).toHaveBeenCalledExactlyOnceWith([
        expect.objectContaining({ archiveId: "a", source: "EXPLORER", context: "root" }),
    ]);
    fixture.componentInstance.context.set("another");
    fixture.detectChanges();
    observeRatio(0.8);
    vi.advanceTimersByTime(1800);
    expect(record).toHaveBeenCalledTimes(2);
    fixture.componentInstance.id.set("c");
    fixture.detectChanges();
    observeRatio(0.8);
    fixture.destroy();
    vi.advanceTimersByTime(3000);
    expect(record).toHaveBeenCalledTimes(2);
});
