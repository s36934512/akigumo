import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";

import { createRedisClient } from "#app/infrastructure/redis/redis.js";
import { RedisStreamProducer } from "#app/infrastructure/redis-stream/producer.js";
import { RedisStreamWorker } from "#app/infrastructure/redis-stream/worker.js";
import { SseEventPublisher } from "#app/infrastructure/sse/publisher/sse-event-publisher.js";
import { SseStream } from "#app/infrastructure/sse/stream/sse-stream.js";

test("malformed messages are discarded, handler failure remains pending until reclaimed and acknowledged", async () => {
    const streamName = randomUUID(),
        consumerGroup = "contract";
    const producerRedis = createRedisClient();
    const producer = new RedisStreamProducer({ producerRedis, streamName });
    const worker = new RedisStreamWorker({
        streamName,
        consumerGroup,
        consumerRedis: createRedisClient(),
        batchSize: 5,
        minIdleTime: 100,
        trimIntervalSeconds: 600,
    });
    const deliveryList: unknown[] = [];
    try {
        await producer.publish("{");
        const id = await producer.publish(JSON.stringify({ id: 17 }));
        const run = worker.run(async (message) => {
            deliveryList.push(message);
            if (deliveryList.length === 1) throw new Error("transient");
        });
        await expect(worker.run(async () => {})).rejects.toThrow(
            "current state",
        );
        await expect
            .poll(
                async () => ({
                    delivered: deliveryList.length,
                    pending: await producerRedis.xpending(
                        streamName,
                        consumerGroup,
                        "-",
                        "+",
                        10,
                    ),
                }),
                { timeout: 8000 },
            )
            .toEqual({ delivered: 2, pending: [] });
        await worker.stop();
        await run;
        expect(deliveryList).toEqual([
            { id, payload: { id: 17 } },
            { id, payload: { id: 17 } },
        ]);
    } finally {
        await worker.stop();
        await producer.close();
    }
});
test("SSE replay excludes the cursor and rejects events with invalid identifiers", async () => {
    const redis = createRedisClient();
    try {
        const stream = new SseStream(redis);
        const publisher = new SseEventPublisher(redis, stream);
        const cursor = await publisher.publish({
            timestamp: 1,
            type: "GRAPH_CHANGED",
            payload: {},
        });
        const event = {
            timestamp: 2,
            type: "ARCHIVE_CHANGED" as const,
            payload: { id: randomUUID() },
        };
        const streamId = await publisher.publish(event);
        await expect(
            publisher.publish({ ...event, payload: { id: "bad" } }),
        ).rejects.toThrow();
        expect(await stream.readAfter(cursor)).toEqual([
            { streamId, message: JSON.stringify(event) },
        ]);
        expect(await stream.read(streamId)).toEqual({
            streamId,
            message: JSON.stringify(event),
        });
        expect(await stream.getLatestId()).toBe(streamId);
        expect(await stream.isCursorAvailable("0-0")).toBe(false);
    } finally {
        await redis.quit();
    }
});
