import { TestBed } from "@angular/core/testing";
import { QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import {
    SseBrokerService,
    type SseHandler,
} from "#app/shared/services/sse-broker.service";
import {
    conceptNeighborsQueryKey,
    conceptRelationshipQueryKey,
    conceptRootQueryKey,
} from "../query/concept.key";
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
    const changedId = "00000000-0000-4000-8000-000000000002";
    const changedKey = ["concept", "equivalence", changedId];
    const otherKey = ["concept", "equivalence", "other"];
    client.setQueryData(changedKey, 1);
    client.setQueryData(otherKey, 1);
    handlerMap.get("GRAPH_CHANGED")?.({ equivalence: [changedId] }, metadata);
    expect(client.getQueryState(changedKey)?.isInvalidated).toBe(true);
    expect(client.getQueryState(otherKey)?.isInvalidated).toBe(false);
    handlerMap.get("CONCEPT_DELETED")?.({ id: "invalid" }, metadata);
    expect(client.getQueryState(["concept", "test"])?.isInvalidated).toBe(
        false,
    );
    const statementKeyList = [
        conceptRootQueryKey,
        ...["subject", "key", "value", "former-value"].flatMap((id) => [
            conceptRelationshipQueryKey(id),
            conceptNeighborsQueryKey(id),
        ]),
        [...conceptRelationshipQueryKey("equivalent"), true],
        [...conceptNeighborsQueryKey("equivalent"), true],
    ];
    for (const key of statementKeyList) client.setQueryData(key, 1);
    handlerMap.get("GRAPH_CHANGED")?.({}, metadata);
    for (const key of statementKeyList)
        expect(client.getQueryState(key)?.isInvalidated).toBe(true);
    expect(client.getQueryState(["concept", "test"])?.isInvalidated).toBe(true);
    expect(client.getQueryState(["search", "test"])?.isInvalidated).toBe(true);
    expect(client.getQueryState(["statistics", "test"])?.isInvalidated).toBe(
        false,
    );
    client.clear();
});
