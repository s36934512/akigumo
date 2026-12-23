import { TestBed } from "@angular/core/testing";
import { QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";

import {
    SseBrokerService,
    type SseHandler,
} from "#app/shared/services/sse-broker.service";

import {
    archiveDetailQueryKey,
    archiveInfiniteTrashQueryKey,
    archiveParentsQueryKey,
} from "../query/archive.key";
import { ArchiveSync } from "./archive.sync";

it.each(["ARCHIVE_CHANGED", "ARCHIVE_DELETED"])(
    "ignores malformed %s payloads and invalidates detail, parents and trash on a valid event",
    (type) => {
        const client = new QueryClient();
        const handlerMap = new Map<string, SseHandler>();
        const broker = {
            listen: vi.fn(),
            registerHandler: (
                _: string,
                eventType: string,
                handler: SseHandler,
            ) => {
                handlerMap.set(eventType, handler);
                return () => handlerMap.delete(eventType);
            },
        };
        TestBed.configureTestingModule({
            providers: [
                { provide: QueryClient, useValue: client },
                { provide: SseBrokerService, useValue: broker },
            ],
        });
        TestBed.inject(ArchiveSync);
        const id = "00000000-0000-4000-8000-000000000001";
        const detail = archiveDetailQueryKey(id);
        const parentsKey = archiveParentsQueryKey(id);
        const trash = archiveInfiniteTrashQueryKey({
            type: "TRASH",
            pageSize: 30,
        });
        const unrelated = ["statistics"];
        for (const key of [detail, parentsKey, trash, unrelated])
            client.setQueryData(key, {});
        const metadata = { notifyId: "1", timestamp: 1 };
        const changedId = "00000000-0000-4000-8000-000000000002";
        const changedKey = ["archive", "reference", changedId, true];
        const otherKey = ["archive", "reference", changedId];
        client.setQueryData(changedKey, 1);
        client.setQueryData(otherKey, 1);
        handlerMap.get("GRAPH_CHANGED")?.(
            { equivalence: [changedId] },
            metadata,
        );
        expect(client.getQueryState(changedKey)?.isInvalidated).toBe(true);
        expect(client.getQueryState(otherKey)?.isInvalidated).toBe(false);
        handlerMap.get(type)?.({ id: "invalid" }, metadata);
        expect(client.getQueryState(detail)?.isInvalidated).toBe(false);
        expect(client.getQueryState(parentsKey)?.isInvalidated).toBe(false);
        expect(client.getQueryState(trash)?.isInvalidated).toBe(false);

        handlerMap.get(type)?.({ id }, metadata);
        expect(client.getQueryState(detail)?.isInvalidated).toBe(true);
        expect(client.getQueryState(parentsKey)?.isInvalidated).toBe(true);
        expect(client.getQueryState(trash)?.isInvalidated).toBe(true);
        expect(client.getQueryState(unrelated)?.isInvalidated).toBe(false);
        const childKey = ["archive", "collection", { parentId: id }];
        client.setQueryData(childKey, []);
        client.setQueryData(detail, { currentFileId: id, versionList: [] });
        handlerMap.get("ARCHIVE_CHANGED")?.(
            { id, upload: { fileId: changedId, succeeded: true } },
            metadata,
        );
        for (const key of [childKey, detail, unrelated])
            expect(client.getQueryState(key)?.isInvalidated).toBe(true);
        TestBed.resetTestingModule();
        expect(handlerMap.size).toBe(0);
        client.clear();
    },
);
