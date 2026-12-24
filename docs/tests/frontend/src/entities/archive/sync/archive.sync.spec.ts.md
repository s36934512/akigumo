# frontend/src/entities/archive/sync/archive.sync.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 6

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import {
    SseBrokerService,
    type SseHandler,
} from "#app/shared/services/sse-broker.service"; // frontend/src/shared/services/sse-broker.service.ts
import {
    archiveDetailQueryKey,
    archiveInfiniteTrashQueryKey,
    archiveParentsQueryKey,
} from "../query/archive.key"; // frontend/src/entities/archive/query/archive.key.ts
import { ArchiveSync } from "./archive.sync"; // frontend/src/entities/archive/sync/archive.sync.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 174ed4ac23b4fdd4498a95d3583deb5fa7b73a4eeb4bf67c31e88b4f3b9e8f5d -->

<a id="case-d36737eb3d18759f67eb7293aba217378841fa1c849f9818f81db552a2a8f3c5"></a>

## ignores malformed %s payloads and invalidates detail, parents and trash on a valid event

待分析 · frontend/src/entities/archive/sync/archive.sync.spec.ts#L17 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 17,
    "value": [
      "ARCHIVE_CHANGED",
      "ARCHIVE_DELETED"
    ]
  },
  {
    "name": "id",
    "line": 40,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "unrelated",
    "line": 47,
    "value": [
      "statistics"
    ]
  },
  {
    "name": "metadata",
    "line": 50,
    "value": {
      "notifyId": "1",
      "timestamp": 1
    }
  },
  {
    "name": "changedId",
    "line": 51,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "changedKey",
    "line": 52,
    "value": [
      "archive",
      "reference",
      "00000000-0000-4000-8000-000000000002",
      true
    ]
  },
  {
    "name": "otherKey",
    "line": 53,
    "value": [
      "archive",
      "reference",
      "00000000-0000-4000-8000-000000000002"
    ]
  },
  {
    "name": "childKey",
    "line": 72,
    "value": [
      "archive",
      "collection",
      {
        "parentId": "00000000-0000-4000-8000-000000000001"
      }
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L23
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L60
expect(client.getQueryState(changedKey)?.isInvalidated).toBe(true)
// L61
expect(client.getQueryState(otherKey)?.isInvalidated).toBe(false)
// L63
expect(client.getQueryState(detail)?.isInvalidated).toBe(false)
// L64
expect(client.getQueryState(parentsKey)?.isInvalidated).toBe(false)
// L65
expect(client.getQueryState(trash)?.isInvalidated).toBe(false)
// L68
expect(client.getQueryState(detail)?.isInvalidated).toBe(true)
// L69
expect(client.getQueryState(parentsKey)?.isInvalidated).toBe(true)
// L70
expect(client.getQueryState(trash)?.isInvalidated).toBe(true)
// L71
expect(client.getQueryState(unrelated)?.isInvalidated).toBe(false)
// L80
expect(client.getQueryState(key)?.isInvalidated).toBe(true)
// L82
expect(handlerMap.size).toBe(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L20　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L21　無法靜態確認 handlerMap 的值

```ts
new Map<string, SseHandler>()
```

- L22　無法靜態確認 broker 的值

```ts
{
            listen: vi.fn(),
            registerHandler: (
                _: string,
                eventType: string,
                handler: SseHandler,
            ) => {
                handlerMap.set(eventType, handler);
                return () => handlerMap.delete(eventType);
            },
        }
```

- L41　無法靜態確認 detail 的值

```ts
archiveDetailQueryKey(id)
```

- L42　無法靜態確認 parentsKey 的值

```ts
archiveParentsQueryKey(id)
```

- L43　無法靜態確認 trash 的值

```ts
archiveInfiniteTrashQueryKey({
            type: "TRASH",
            pageSize: 30,
        })
```
