import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";

import { createConceptSearch } from "./concept-search";

afterEach(() => vi.useRealTimers());

it("debounces rapid edits, trims the final phrase and clears the search for whitespace", () => {
    vi.useFakeTimers();
    const input = signal("old");
    const keyword = TestBed.runInInjectionContext(() =>
        createConceptSearch(input),
    );
    TestBed.tick();
    vi.advanceTimersByTime(200);

    input.set("  new term ");
    TestBed.tick();
    vi.advanceTimersByTime(249);
    expect(keyword()).toBe("");
    vi.advanceTimersByTime(1);
    expect(keyword()).toBe("new term");

    input.set("  ");
    TestBed.tick();
    vi.advanceTimersByTime(250);
    expect(keyword()).toBe("");
});
