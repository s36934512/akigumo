import { TestBed } from "@angular/core/testing";
import { provideRouter } from "@angular/router";
import { QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { SseBrokerService } from "#app/shared/services/sse-broker.service";
import { App } from "./app";

describe("App", () => {
    const registerHandler = vi.fn(() => vi.fn());
    beforeEach(async () => {
        registerHandler.mockClear();
        await TestBed.configureTestingModule({
            imports: [App],
            providers: [
                provideRouter([]),
                { provide: QueryClient, useFactory: () => new QueryClient() },
                {
                    provide: SseBrokerService,
                    useValue: { registerHandler, listen: vi.fn() },
                },
            ],
        }).compileComponents();
    });

    it("starts archive and concept synchronization and releases handlers", () => {
        const fixture = TestBed.createComponent(App);
        for (const type of [
            "ARCHIVE_CHANGED",
            "ARCHIVE_DELETED",
            "CONCEPT_DELETED",
            "GRAPH_CHANGED",
        ]) {
            expect(registerHandler).toHaveBeenCalledWith(
                "/api/v1/stream",
                type,
                expect.any(Function),
            );
        }
        fixture.destroy();
        TestBed.resetTestingModule();
        for (const unregister of registerHandler.mock.results)
            expect(unregister.value).toHaveBeenCalledOnce();
    });

    it("renders the application router outlet", async () => {
        const fixture = TestBed.createComponent(App);
        await fixture.whenStable();
        const compiled: HTMLElement = fixture.nativeElement;
        expect(compiled.querySelector("router-outlet")).toBeTruthy();
    });
});
