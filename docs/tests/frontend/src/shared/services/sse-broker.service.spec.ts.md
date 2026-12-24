# frontend/src/shared/services/sse-broker.service.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 12

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　SseBrokerService

### 匯入與環境依賴

```ts
import { PLATFORM_ID } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { SseBrokerService } from "./sse-broker.service"; // frontend/src/shared/services/sse-broker.service.ts
```

### 共用前置與清理

```ts
// L29
afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
})
```

<!-- sourceHash 976e945a3b56cc48ba9683ca5cb2702ad019906beccc7878ad5bdac236ff5f16 -->

<a id="case-1845226823bc4770736990475dd9015e1e1651694409316163d00995ab059118"></a>

## SseBrokerService › shares one connection per URL and routes messages by stream and type until unsubscribed

待分析 · frontend/src/shared/services/sse-broker.service.spec.ts#L35 列 5

靜態擷取（static）　適用 hooks L29

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "streamList",
    "line": 16,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L15、L7

### Mock 設定

```ts
// L37
vi.fn()
// L38
vi.fn()
// L39
vi.fn()
// L31
vi.restoreAllMocks()
// L17
vi.stubGlobal(
        "EventSource",
        class extends TestStream {
            constructor(readonly url: string) {
                super();
                streamList.push(this);
            }
        },
    )
// L8
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L58
expect(streamList).toHaveLength(2)
// L59
expect(first).toHaveBeenCalledExactlyOnceWith(
            { id: "book" },
            { timestamp: 42, notifyId: "notice" },
        )
// L63
expect(second).toHaveBeenCalledTimes(2)
// L64
expect(unrelated).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L36　無法靜態確認 { broker, streamList } 的值

```ts
createBroker()
```

- L37　無法靜態確認 first 的值

```ts
vi.fn()
```

- L38　無法靜態確認 second 的值

```ts
vi.fn()
```

- L39　無法靜態確認 unrelated 的值

```ts
vi.fn()
```

- L43　無法靜態確認 unsubscribe 的值

```ts
broker.registerHandler("/events", "changed", first)
```

- L48　無法靜態確認 message 的值

```ts
JSON.stringify({
            type: "changed",
            payload: { id: "book" },
            timestamp: 42,
            notifyId: "notice",
        })
```

<!-- sourceHash 520376f8f00793e5274758ca3fad0497b29c688f68a251da7730bd85b05a4013 -->

<a id="case-b3701b84001ee52e29843537e48143809d0c4a5266b4dab385dc7ec0eb64d397"></a>

## SseBrokerService › recovers after malformed messages and drops obsolete listeners when reconnecting

待分析 · frontend/src/shared/services/sse-broker.service.spec.ts#L67 列 5

靜態擷取（static）　適用 hooks L29

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "streamList",
    "line": 16,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L15、L7

### Mock 設定

```ts
// L69
vi
            .spyOn(console, "error")
            .mockImplementation(() => {})
// L69
vi
            .spyOn(console, "error")
// L72
vi.spyOn(console, "warn").mockImplementation(() => {})
// L72
vi.spyOn(console, "warn")
// L73
vi.fn()
// L31
vi.restoreAllMocks()
// L17
vi.stubGlobal(
        "EventSource",
        class extends TestStream {
            constructor(readonly url: string) {
                super();
                streamList.push(this);
            }
        },
    )
// L8
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L79
expect(errorLog).toHaveBeenCalledOnce()
// L80
expect(handler).toHaveBeenCalledOnce()
// L85
expect(warnLog).toHaveBeenCalledOnce()
// L86
expect(handler).toHaveBeenCalledOnce()
// L91
expect(stream.close).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L68　無法靜態確認 { broker, streamList } 的值

```ts
createBroker()
```

- L69　無法靜態確認 errorLog 的值

```ts
vi
            .spyOn(console, "error")
            .mockImplementation(() => {})
```

- L72　無法靜態確認 warnLog 的值

```ts
vi.spyOn(console, "warn").mockImplementation(() => {})
```

- L73　無法靜態確認 handler 的值

```ts
vi.fn()
```

- L74　無法靜態確認 message 的值

```ts
JSON.stringify({ type: "changed", payload: {} })
```

<!-- sourceHash 01934e985bb883bfc55ed66d9b30df8c800633eadf7256db36d20b5ddad11a2d -->

<a id="case-48a28cc265b1eda06eac2bff7a4121e87f304aab56a23e03fdc43df3ce0c1504"></a>

## SseBrokerService › skips opening streams on the server

待分析 · frontend/src/shared/services/sse-broker.service.spec.ts#L94 列 5

靜態擷取（static）　適用 hooks L29

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "streamList",
    "line": 16,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L15、L7

### Mock 設定

```ts
// L31
vi.restoreAllMocks()
// L17
vi.stubGlobal(
        "EventSource",
        class extends TestStream {
            constructor(readonly url: string) {
                super();
                streamList.push(this);
            }
        },
    )
// L8
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L98
expect(streamList).toHaveLength(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L96　無法靜態確認 { broker, streamList } 的值

```ts
createBroker()
```
