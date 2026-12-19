import { TestBed } from "@angular/core/testing";
import { QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import {
    SseBrokerService,
    type SseHandler,
} from "#app/shared/services/sse-broker.service";
import { ConceptSync } from "./concept.sync";

it("refreshes concept and search queries on graph events without clearing unrelated data", () => {
    const client = new QueryClient();
    const handlerMap = new Map<string, SseHandler>();
    const broker = {
        listen: vi.fn(),
        registerHandler: (_: string, type: string, handler: SseHandler) => {
            handlerMap.set(type, handler);
            return () => handlerMap.delete(type);
        },
    };
    TestBed.configureTestingModule({
        providers: [
            { provide: QueryClient, useValue: client },
            { provide: SseBrokerService, useValue: broker },
        ],
    });
    TestBed.inject(ConceptSync);
    for (const key of ["concept", "search", "statistics"])
        client.setQueryData([key, "test"], 1);
    const metadata = { notifyId: "1", timestamp: 1 };
    handlerMap.get("CONCEPT_DELETED")?.({ id: "invalid" }, metadata);
    expect(client.getQueryState(["concept", "test"])?.isInvalidated).toBe(
        false,
    );
    handlerMap.get("GRAPH_CHANGED")?.({}, metadata);
    expect(client.getQueryState(["concept", "test"])?.isInvalidated).toBe(true);
    expect(client.getQueryState(["search", "test"])?.isInvalidated).toBe(true);
    expect(client.getQueryState(["statistics", "test"])?.isInvalidated).toBe(
        false,
    );
    client.clear();
});
