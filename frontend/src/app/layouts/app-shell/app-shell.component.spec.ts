import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import { DefaultService, SearchService } from "#app/shared/api";
import { AppShellComponent } from "./app-shell.component";

function renderShell() {
    const search = vi.fn();
    TestBed.configureTestingModule({
        providers: [
            provideRouter([]),
            provideTanStackQuery(
                () =>
                    new QueryClient({
                        defaultOptions: { queries: { retry: false } },
                    }),
            ),
            { provide: SearchService, useValue: { postApiV1Search: search } },
            { provide: DefaultService, useValue: {} },
        ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), "navigate").mockResolvedValue(true);
    const fixture = TestBed.createComponent(AppShellComponent);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;
    const click = (selector: string) => {
        const button = host.querySelector<HTMLElement>(selector);
        if (!button) throw new Error(`Missing control ${selector}`);
        button.click();
        fixture.detectChanges();
    };
    const openSearch = () => {
        click("widget-app-header header > div button");
        const input = host.querySelector("feature-search-panel input");
        if (!(input instanceof HTMLInputElement)) throw new Error("Missing search input");
        return (value: string) => {
            input.value = value;
            input.dispatchEvent(new Event("input"));
            fixture.detectChanges();
        };
    };
    return { fixture, host, click, openSearch, search, navigate };
}

afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
});

it("coordinates rail, hidden, overlay and pinned modes with header and sidebar controls", () => {
    const { fixture, click, host } = renderShell();
    const shell = fixture.componentInstance;
    click('[aria-label="收合選單"] button');
    expect(shell.sidebarMode()).toBe("rail");
    click('[aria-label="切換為覆蓋模式"] button');
    expect(shell.sidebarMode()).toBe("hidden");

    const trigger = host.querySelector('[aria-label="展開導航側欄"] button');
    trigger?.dispatchEvent(new FocusEvent("focusin", { bubbles: true }));
    expect(shell.showSidebarTrigger()).toBe(true);
    trigger?.dispatchEvent(new FocusEvent("focusout", { bubbles: true }));
    expect(shell.showSidebarTrigger()).toBe(false);
    click('[aria-label="展開導航側欄"] button');
    expect(shell.sidebarMode()).toBe("overlay");
    click('[aria-label="切換為固定模式"] button');
    expect(shell.sidebarMode()).toBe("pinned");

    click('button[aria-label="Toggle sidebar"]');
    expect(shell.sidebarMode()).toBe("hidden");
    click('button[aria-label="Toggle sidebar"]');
    expect(shell.sidebarMode()).toBe("pinned");
});

function getSearchResult(name: string) {
    const archive = {
        id: "id",
        name,
        type: "FILE_CONTAINER",
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
    };
    return {
        archive: {
            returnedCount: 1,
            truncated: true,
            resultList: [
                {
                    archive,
                    currentFileId: null,
                    matchList: [
                        { source: "NAME" },
                        { source: "CONCEPT", conceptId: "id", name: "Tag" },
                    ],
                },
            ],
        },
        concept: { returnedCount: 1, truncated: false, resultList: [{ id: "id", name: "Tag" }] },
    };
}

it.each(["archive", "concept"])(
    "debounces search and closes the overlay on %s navigation",
    async (entityType) => {
        const { fixture, host, openSearch, navigate, search, click } = renderShell();
        search.mockResolvedValue(getSearchResult("Match"));
        vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
        const type = openSearch();
        type("  ");
        vi.advanceTimersByTime(300);
        fixture.detectChanges();
        expect(search).not.toHaveBeenCalled();
        type("a");
        vi.advanceTimersByTime(200);
        type("  alpha ");
        vi.advanceTimersByTime(299);
        fixture.detectChanges();
        expect(search).not.toHaveBeenCalled();
        vi.advanceTimersByTime(1);
        fixture.detectChanges();
        vi.useRealTimers();

        await vi.waitFor(() => {
            fixture.detectChanges();
            expect(host.textContent).toContain("Match");
        });
        expect(search).toHaveBeenCalledExactlyOnceWith(
            expect.objectContaining({ keyword: "alpha" }),
        );
        expect(host.textContent).toContain("Concept · Tag");
        expect(host.textContent).toContain("僅顯示部分結果");
        const group = "feature-search-panel [role=group]";
        click(group + " button:nth-child(3)");
        expect(host.textContent).not.toContain("Match");
        click(group + " button:nth-child(2)");
        expect(host.querySelector("feature-search-panel .pi-tag")).toBeNull();
        click(group + " button:first-child");
        click(
            entityType === "archive"
                ? '[aria-label="開啟 Archive Match"]'
                : "feature-search-panel .pi-tag",
        );
        fixture.detectChanges();
        expect(host.querySelector("widget-search-overlay")).toBeNull();
        expect(navigate.mock.calls).toEqual(
            entityType === "archive"
                ? [[["/archive", "id"], { state: { activitySource: "SEARCH" } }]]
                : [[["/ontology"], { queryParams: { conceptId: "id" } }]],
        );
    },
);

it("keeps clicks inside search local and dismisses backdrop clicks without navigation", () => {
    const { host, openSearch, click, navigate } = renderShell();
    openSearch();
    click("feature-search-panel input");
    expect(host.querySelector("feature-search-panel")).not.toBeNull();
    click("widget-search-overlay > div");
    expect(host.querySelector("feature-search-panel")).toBeNull();
    expect(navigate).not.toHaveBeenCalled();
});

it("opens help, records without executing the previous action, and edits mouse preferences live", async () => {
    const { fixture } = renderShell();
    const shell = fixture.componentInstance;
    const key = (target: EventTarget, key: string, shiftKey = false) => {
        target.dispatchEvent(
            new KeyboardEvent("keydown", { key, shiftKey, bubbles: true, cancelable: true }),
        );
        fixture.detectChanges();
    };
    try {
        key(document, "?", true);
        expect(shell.settingsOpen()).toBe(true);
        const record = document.querySelector<HTMLButtonElement>(
            'button[aria-label="修改顯示快捷鍵說明快捷鍵"]',
        )!;
        record.click();
        fixture.detectChanges();
        key(record, "Escape");
        expect(shell.settingsOpen()).toBe(true);
        expect(document.querySelector("[role=alert]")?.textContent).toContain("衝突");
        key(record, "H", true);
        expect(record.parentElement?.textContent).toContain("Shift+H");
        const select = document.querySelector<HTMLSelectElement>(
            "feature-interaction-settings select",
        )!;
        select.value = "NAVIGATE_BACK";
        select.dispatchEvent(new Event("change"));
        fixture.detectChanges();
        expect(document.body.textContent).toContain("意外離開");
        key(document, "Escape");
        await vi.waitFor(() => {
            fixture.detectChanges();
            expect(shell.settingsOpen()).toBe(false);
        });
        key(document, "?", true);
        expect(shell.settingsOpen()).toBe(false);
        key(document, "H", true);
        expect(shell.settingsOpen()).toBe(true);
    } finally {
        localStorage.removeItem("akigumo.interaction");
    }
});

it.each(["ctrlKey", "metaKey"])(
    "opens by %s + K and closes from the input with Escape",
    (modifier) => {
        const { host, fixture } = renderShell();
        document.dispatchEvent(
            new KeyboardEvent("keydown", {
                key: "k",
                [modifier]: true,
                bubbles: true,
                cancelable: true,
            }),
        );
        fixture.detectChanges();
        const input = host.querySelector("feature-search-panel input");
        expect(input).toBeTruthy();
        input?.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        fixture.detectChanges();
        expect(host.querySelector("widget-search-overlay")).toBeNull();
    },
);

it("keeps the current result when a slower previous request finishes", async () => {
    const { host, fixture, search, openSearch } = renderShell();
    let finish!: (result: unknown) => void;
    search
        .mockReturnValueOnce(new Promise((resolve) => (finish = resolve)))
        .mockResolvedValueOnce(getSearchResult("Current"));
    const type = openSearch();
    type("first");
    expect(host.textContent).toContain("搜尋中");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(search).toHaveBeenCalledTimes(1);
    });
    type("second");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.textContent).toContain("Current");
    });
    finish(getSearchResult("Previous"));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(host.textContent).toContain("Current");
    expect(host.textContent).not.toContain("Previous");
});

it("shows an error and retries to an empty result", async () => {
    const { host, fixture, search, openSearch, click } = renderShell();
    const empty = { returnedCount: 0, truncated: false, resultList: [] };
    search
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce({ archive: empty, concept: empty });
    openSearch()("missing");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.textContent).toContain("搜尋失敗");
    });
    click("feature-search-panel [role=alert] button");
    await vi.waitFor(() => {
        fixture.detectChanges();
        expect(host.textContent).toContain("找不到符合的結果");
    });
});
