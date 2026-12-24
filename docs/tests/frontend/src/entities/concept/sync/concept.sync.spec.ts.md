# frontend/src/entities/concept/sync/concept.sync.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 4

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
    conceptNeighborsQueryKey,
    conceptRelationshipQueryKey,
    conceptRootQueryKey,
} from "../query/concept.key"; // frontend/src/entities/concept/query/concept.key.ts
import { ConceptSync } from "./concept.sync"; // frontend/src/entities/concept/sync/concept.sync.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash ba395adffb2b943b7fb6e0f97bf2a7d3e45d6f2d9bd955322380d2df9af22463 -->

<a id="case-1b2076bb5e05f7f3687e7a335c1042fa6c492655e6449b28f8c23adc52d2794a"></a>

## refreshes concept and search queries on graph events without clearing unrelated data

待分析 · frontend/src/entities/concept/sync/concept.sync.spec.ts#L16 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "metadata",
    "line": 35,
    "value": {
      "notifyId": "1",
      "timestamp": 1
    }
  },
  {
    "name": "changedId",
    "line": 36,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "changedKey",
    "line": 37,
    "value": [
      "concept",
      "equivalence",
      "00000000-0000-4000-8000-000000000002"
    ]
  },
  {
    "name": "otherKey",
    "line": 38,
    "value": [
      "concept",
      "equivalence",
      "other"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L20
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L42
expect(client.getQueryState(changedKey)?.isInvalidated).toBe(true)
// L43
expect(client.getQueryState(otherKey)?.isInvalidated).toBe(false)
// L45
expect(client.getQueryState(["concept", "test"])?.isInvalidated).toBe(
        false,
    )
// L60
expect(client.getQueryState(key)?.isInvalidated).toBe(true)
// L61
expect(client.getQueryState(["concept", "test"])?.isInvalidated).toBe(true)
// L62
expect(client.getQueryState(["search", "test"])?.isInvalidated).toBe(true)
// L63
expect(client.getQueryState(["statistics", "test"])?.isInvalidated).toBe(
        false,
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L17　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L18　無法靜態確認 handlerMap 的值

```ts
new Map<string, SseHandler>()
```

- L19　無法靜態確認 broker 的值

```ts
{
        listen: vi.fn(),
        registerHandler: (_: string, type: string, handler: SseHandler) => {
            handlerMap.set(type, handler);
            return () => handlerMap.delete(type);
        },
    }
```

- L48　無法靜態確認 statementKeyList 的值

```ts
[
        conceptRootQueryKey,
        ...["subject", "key", "value", "former-value"].flatMap((id) => [
            conceptRelationshipQueryKey(id),
            conceptNeighborsQueryKey(id),
        ]),
        [...conceptRelationshipQueryKey("equivalent"), true],
        [...conceptNeighborsQueryKey("equivalent"), true],
    ]
```
