import { PLATFORM_ID } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";

import { SseBrokerService } from "./sse-broker.service";

class TestStream extends EventTarget {
    readonly close = vi.fn();

    send(data: string) {
        this.dispatchEvent(new MessageEvent("message", { data }));
    }
}

function createBroker() {
    const streamList: TestStream[] = [];
    vi.stubGlobal(
        "EventSource",
        class extends TestStream {
            constructor(readonly url: string) {
                super();
                streamList.push(this);
            }
        },
    );
    return { broker: TestBed.inject(SseBrokerService), streamList };
}

afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
});

describe("SseBrokerService", () => {
    it("shares one connection per URL and routes messages by stream and type until unsubscribed", () => {
        const { broker, streamList } = createBroker();
        const first = vi.fn();
        const second = vi.fn();
        const unrelated = vi.fn();
        broker.listen("/events");
        broker.listen("/events");
        broker.listen("/other");
        const unsubscribe = broker.registerHandler("/events", "changed", first);
        broker.registerHandler("/events", "changed", second);
        broker.registerHandler("/other", "changed", unrelated);
        broker.registerHandler("/events", "deleted", unrelated);

        const message = JSON.stringify({
            type: "changed",
            payload: { id: "book" },
            timestamp: 42,
            notifyId: "notice",
        });
        streamList[0].send(message);
        unsubscribe();
        streamList[0].send(message);

        expect(streamList).toHaveLength(2);
        expect(first).toHaveBeenCalledExactlyOnceWith(
            { id: "book" },
            { timestamp: 42, notifyId: "notice" },
        );
        expect(second).toHaveBeenCalledTimes(2);
        expect(unrelated).not.toHaveBeenCalled();
    });

    it("recovers after malformed messages and drops obsolete listeners when reconnecting", () => {
        const { broker, streamList } = createBroker();
        const errorLog = vi
            .spyOn(console, "error")
            .mockImplementation(() => {});
        const warnLog = vi.spyOn(console, "warn").mockImplementation(() => {});
        const handler = vi.fn();
        const message = JSON.stringify({ type: "changed", payload: {} });
        broker.registerHandler("/events", "changed", handler);
        broker.listen("/events");
        streamList[0].send("{");
        streamList[0].send(message);
        expect(errorLog).toHaveBeenCalledOnce();
        expect(handler).toHaveBeenCalledOnce();

        broker.close("/events");
        broker.listen("/events");
        streamList[1].send(message);
        expect(warnLog).toHaveBeenCalledOnce();
        expect(handler).toHaveBeenCalledOnce();

        broker.listen("/other");
        TestBed.resetTestingModule();
        for (const stream of streamList)
            expect(stream.close).toHaveBeenCalledOnce();
    });

    it("skips opening streams on the server", () => {
        TestBed.overrideProvider(PLATFORM_ID, { useValue: "server" });
        const { broker, streamList } = createBroker();
        broker.listen("/events");
        expect(streamList).toHaveLength(0);
    });
});
