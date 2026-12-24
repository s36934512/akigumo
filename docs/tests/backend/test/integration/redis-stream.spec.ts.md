# backend/test/integration/redis-stream.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 12

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { createRedisClient } from "#app/infrastructure/redis/redis.js"; // backend/src/infrastructure/redis/redis.ts
import { RedisStreamProducer } from "#app/infrastructure/redis-stream/producer.js"; // backend/src/infrastructure/redis-stream/producer.ts
import { RedisStreamWorker } from "#app/infrastructure/redis-stream/worker.js"; // backend/src/infrastructure/redis-stream/worker.ts
import { SseEventPublisher } from "#app/infrastructure/sse/publisher/sse-event-publisher.js"; // backend/src/infrastructure/sse/publisher/sse-event-publisher.ts
import { SseStream } from "#app/infrastructure/sse/stream/sse-stream.js"; // backend/src/infrastructure/sse/stream/sse-stream.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 769965300204bfa06181de9201d0f91e6333356cbfdc7c352de5f6da74fe3235 -->

<a id="case-05c52e17ec219076e7085d0a09771abaf5bb66eeaeea344c5c3a4fccedb2f774"></a>

## malformed messages are discarded, handler failure remains pending until reclaimed and acknowledged

待分析 · backend/test/integration/redis-stream.spec.ts#L10 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "consumerGroup",
    "line": 12,
    "value": "contract"
  },
  {
    "name": "deliveryList",
    "line": 23,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L31
expect(worker.run(async () => {})).rejects.toThrow(
            "current state",
        )
// L34
expect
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
            .toEqual({ delivered: 2, pending: [] })
// L51
expect(deliveryList).toEqual([
            { id, payload: { id: 17 } },
            { id, payload: { id: 17 } },
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L11　無法靜態確認 streamName 的值

```ts
randomUUID()
```

- L13　無法靜態確認 producerRedis 的值

```ts
createRedisClient()
```

- L14　無法靜態確認 producer 的值

```ts
new RedisStreamProducer({ producerRedis, streamName })
```

- L15　無法靜態確認 worker 的值

```ts
new RedisStreamWorker({
        streamName,
        consumerGroup,
        consumerRedis: createRedisClient(),
        batchSize: 5,
        minIdleTime: 100,
        trimIntervalSeconds: 600,
    })
```

- L26　無法靜態確認 id 的值

```ts
await producer.publish(JSON.stringify({ id: 17 }))
```

- L27　無法靜態確認 run 的值

```ts
worker.run(async (message) => {
            deliveryList.push(message);
            if (deliveryList.length === 1) throw new Error("transient");
        })
```

<!-- sourceHash c40143ce0afffc134616ee0b66e9b6b3d777b1cb238a4582bcaba42eab01edc1 -->

<a id="case-436912feee9bcc9535a33a5cb5173a6ad678f2d7988df11968e4d453a3ef41a8"></a>

## SSE replay excludes the cursor and rejects events with invalid identifiers

待分析 · backend/test/integration/redis-stream.spec.ts#L60 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L76
expect(
            publisher.publish({ ...event, payload: { id: "bad" } }),
        ).rejects.toThrow()
// L79
expect(await stream.readAfter(cursor)).toEqual([
            { streamId, message: JSON.stringify(event) },
        ])
// L82
expect(await stream.read(streamId)).toEqual({
            streamId,
            message: JSON.stringify(event),
        })
// L86
expect(await stream.getLatestId()).toBe(streamId)
// L87
expect(await stream.isCursorAvailable("0-0")).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L61　無法靜態確認 redis 的值

```ts
createRedisClient()
```

- L63　無法靜態確認 stream 的值

```ts
new SseStream(redis)
```

- L64　無法靜態確認 publisher 的值

```ts
new SseEventPublisher(redis, stream)
```

- L65　無法靜態確認 cursor 的值

```ts
await publisher.publish({
            timestamp: 1,
            type: "GRAPH_CHANGED",
            payload: {},
        })
```

- L70　無法靜態確認 event 的值

```ts
{
            timestamp: 2,
            type: "ARCHIVE_CHANGED" as const,
            payload: { id: randomUUID() },
        }
```

- L75　無法靜態確認 streamId 的值

```ts
await publisher.publish(event)
```
