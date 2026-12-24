# frontend/src/app/archive-mutation.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 11

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import {
    InfiniteQueryObserver,
    provideTanStackQuery,
    QueryClient,
    QueryObserver,
} from "@tanstack/angular-query";
import { vi } from "vitest";
import {
    ArchiveCollectionQuery,
    ArchiveQuery,
    ArchiveSync,
} from "#app/entities/archive"; // frontend/src/entities/archive/index.ts
import { injectAttachArchiveMutation } from "#app/features/attach-archive"; // frontend/src/features/attach-archive/index.ts
import { injectCreateArchiveMutation } from "#app/features/create-archive"; // frontend/src/features/create-archive/index.ts
import { injectDeleteArchiveMutation } from "#app/features/delete-archive"; // frontend/src/features/delete-archive/index.ts
import { injectReorderArchiveMutation } from "#app/features/reorder-archive"; // frontend/src/features/reorder-archive/index.ts
import { injectRestoreArchiveMutation } from "#app/features/restore-archive"; // frontend/src/features/restore-archive/index.ts
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import {
    SseBrokerService,
    type SseHandler,
} from "#app/shared/services/sse-broker.service"; // frontend/src/shared/services/sse-broker.service.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 75e4f19bdda42c592b38231b908214f805db4adf698135e21bd43cb75a92554a -->

<a id="case-41ed01d48f083e5c5e677e32a5ffb71d7378cfe77c3ed6b20f969c6e042f39ea"></a>

## refreshes the active collection after create, delete, restore, reorder and attach

待分析 · frontend/src/app/archive-mutation.spec.ts#L26 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archiveId",
    "line": 68,
    "value": "11111111-1111-4111-8111-111111111111"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L28
vi.fn().mockResolvedValue({
        type: "LIST_ARCHIVE",
        data: {
            archiveList: [],
            pagination: {
                total: 0,
                pageSize: 30,
                nextCursor: null,
                previousCursor: null,
                hasPreviousPage: false,
                hasNextPage: false,
            },
        },
    })
// L28
vi.fn()
// L49
vi.fn().mockResolvedValue({workflowId:"attach"})
// L49
vi.fn()
// L50
vi.fn().mockResolvedValue({ status:"SUCCESS" })
// L50
vi.fn()
// L51
vi.fn().mockResolvedValue({})
// L51
vi.fn()
// L52
vi.fn().mockResolvedValue({})
// L52
vi.fn()
// L53
vi.fn().mockResolvedValue({})
// L53
vi.fn()
// L54
vi.fn().mockResolvedValue({ workflowId: "order" })
// L54
vi.fn()
// L55
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L55
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L71
expect(request).toHaveBeenCalledTimes(1)
// L78
expect(request).toHaveBeenCalledTimes(2)
// L85
expect(request).toHaveBeenCalledTimes(3)
// L89
expect(request).toHaveBeenCalledTimes(4)
// L96
expect(request).toHaveBeenCalledTimes(5)
// L103
expect(request).toHaveBeenCalledTimes(6)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L27　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L28　無法靜態確認 request 的值

```ts
vi.fn().mockResolvedValue({
        type: "LIST_ARCHIVE",
        data: {
            archiveList: [],
            pagination: {
                total: 0,
                pageSize: 30,
                nextCursor: null,
                previousCursor: null,
                hasPreviousPage: false,
                hasNextPage: false,
            },
        },
    })
```

- L60　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        TestBed.inject(ArchiveCollectionQuery).infiniteCollection(
            { scope: { type: "ROOT" } },
            1,
        ),
    )
```

- L67　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

<!-- sourceHash 5b629936aa2739a5f30bf3874c4a48b94e016e7ec943eca73903543185778bb5 -->

<a id="case-382661a3a2d4b45d9d98a7077e0e211b52b9eb2df5dcaba6d0e8d3042bd2f864"></a>

## refreshes active parents after attach, graph completion, delete and restore

待分析 · frontend/src/app/archive-mutation.spec.ts#L109 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archiveId",
    "line": 110,
    "value": "11111111-1111-4111-8111-111111111111"
  },
  {
    "name": "parent",
    "line": 111,
    "value": {
      "type": "ARCHIVE",
      "archiveId": "22222222-2222-4222-8222-222222222222"
    }
  },
  {
    "name": "root",
    "line": 116,
    "value": {
      "type": "ROOT"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L117
vi.fn().mockResolvedValue({ parentList: [root] })
// L117
vi.fn()
// L128
vi.fn()
// L143
vi.fn().mockResolvedValue({workflowId:"attach"})
// L143
vi.fn()
// L144
vi.fn().mockResolvedValue({ status:"SUCCESS" })
// L144
vi.fn()
// L145
vi.fn().mockResolvedValue({})
// L145
vi.fn()
// L146
vi.fn().mockResolvedValue({})
// L146
vi.fn()
// L169
request.mockResolvedValue({ parentList: [root, series] })
// L175
request.mockResolvedValue({ parentList: [root] })
// L184
request.mockResolvedValue({ parentList: [root, series] })
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L153
expect(query.queryKey).toEqual(["archive", "parents", archiveId])
// L158
expect(readParentList()).toEqual([root])
// L166
expect(request).toHaveBeenCalledTimes(2)
// L167
expect(readParentList()).toEqual([root])
// L172
expect(readParentList()).toEqual([root, series])
// L182
expect(readParentList()).toEqual([root])
// L189
expect(readParentList()).toEqual([root, series])
// L191
expect(request).toHaveBeenCalledTimes(5)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L115　無法靜態確認 series 的值

```ts
{ ...parent, name: "Series", archiveType: "SERIES" }
```

- L117　無法靜態確認 request 的值

```ts
vi.fn().mockResolvedValue({ parentList: [root] })
```

- L118　無法靜態確認 client 的值

```ts
new QueryClient({
        defaultOptions: { queries: { staleTime: Infinity } },
    })
```

- L121　無法靜態確認 handlerMap 的值

```ts
new Map<string, SseHandler>()
```

- L152　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveQuery).parents(archiveId)
```

- L154　無法靜態確認 observer 的值

```ts
new QueryObserver(client, query)
```

- L155　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```
