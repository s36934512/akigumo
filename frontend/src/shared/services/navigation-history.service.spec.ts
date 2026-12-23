import { Location } from "@angular/common";
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { vi } from "vitest";

import { NavigationHistoryService } from "./navigation-history.service";

function setupNavigation() {
    TestBed.configureTestingModule({
        providers: [
            provideRouter([
                { path: "", pathMatch: "full", redirectTo: "explorer" },
                { path: "blocked", canActivate: [() => false], children: [] },
                { path: "**", children: [] },
            ]),
        ],
    });
    const router = TestBed.inject(Router);
    router.setUpLocationChangeListener();
    return {
        router,
        location: TestBed.inject(Location),
        history: TestBed.inject(NavigationHistoryService),
    };
}

it("uses the supplied fallback on direct entry even with prior browser history", async () => {
    const { router, location, history } = setupNavigation();
    const back = vi.spyOn(location, "back");
    location.go("/before-startup");
    await router.navigateByUrl("/archive/a");
    expect(history.hasPreviousPage()).toBe(false);

    history.goBack("/trash");
    await vi.waitFor(() => expect(router.url).toBe("/trash"));
    expect(back).not.toHaveBeenCalled();
});

it("resets history when the browser restores an untracked entry", async () => {
    const { router, location, history } = setupNavigation();
    location.go("/before-startup");
    await router.navigateByUrl("/explorer");
    await router.navigateByUrl("/archive/a");

    location.historyGo(-2);
    await vi.waitFor(() => expect(router.url).toBe("/before-startup"));
    expect(history.hasPreviousPage()).toBe(false);
});

it("restores the previous URL and tracks browser forward and back across repeated URLs", async () => {
    const { router, location, history } = setupNavigation();
    const back = vi.spyOn(location, "back");
    const origin = "/ontology?concept=42#selection";
    await router.navigateByUrl(origin);
    await router.navigateByUrl("/archive/a");
    await router.navigateByUrl(origin);
    expect(history.hasPreviousPage()).toBe(true);

    history.goBack("/explorer");
    expect(back).toHaveBeenCalledOnce();
    await vi.waitFor(() => expect(router.url).toBe("/archive/a"));
    history.goBack("/explorer");
    await vi.waitFor(() => expect(router.url).toBe(origin));
    expect(history.hasPreviousPage()).toBe(false);

    location.forward();
    await vi.waitFor(() => expect(router.url).toBe("/archive/a"));
    expect(history.hasPreviousPage()).toBe(true);
    history.goBack("/explorer");
    await vi.waitFor(() => expect(router.url).toBe(origin));
    expect(history.hasPreviousPage()).toBe(false);
});

it("counts only successful navigations that add a browser entry", async () => {
    const { router, history } = setupNavigation();
    await router.navigateByUrl("/");
    await router.navigateByUrl("/blocked");
    await router.navigateByUrl("/explorer");
    await router.navigateByUrl("/archive/a", { replaceUrl: true });
    await router.navigateByUrl("/archive/b", { skipLocationChange: true });
    expect(history.hasPreviousPage()).toBe(false);

    await router.navigateByUrl("/archive/c");
    history.goBack("/explorer");
    await vi.waitFor(() => expect(router.url).toBe("/archive/a"));
    expect(history.hasPreviousPage()).toBe(false);
});

it("only dispatches shortcut navigation within known back and forward history", async () => {
    const { router, history } = setupNavigation();
    await router.navigateByUrl("/explorer");
    expect(history.navigateHistory(-1)).toBe(false);
    await router.navigateByUrl("/trash");
    expect(history.navigateHistory(1)).toBe(false);
    expect(history.navigateHistory(-1)).toBe(true);
    await vi.waitFor(() => expect(router.url).toBe("/explorer"));
    expect(history.navigateHistory(1)).toBe(true);
    await vi.waitFor(() => expect(router.url).toBe("/trash"));
});
