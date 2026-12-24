# frontend/src/entities/concept/query/concept.query.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　4 / 0 / 4 / 0 / 19

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { InfiniteQueryObserver, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { ConceptQuery } from "./concept.query"; // frontend/src/entities/concept/query/concept.query.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 0befd0be444894bf38d57692e0c3f0e9276a6c6b6dc12cd5be4dad198d9d0944 -->

<a id="case-1bc9f0c95e46fd7cfa560d28a28868b322da44df6d89be5bb846e148def44d5e"></a>

## accepts the current root body and follows neighbor cursors without mixing caches

待分析 · frontend/src/entities/concept/query/concept.query.spec.ts#L8 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "category",
    "line": 9,
    "value": {
      "nodeList": [],
      "pagination": {
        "page": 1,
        "pageSize": 30,
        "total": 0,
        "totalPage": 0,
        "hasNextPage": false
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L19
vi
        .fn()
        .mockResolvedValueOnce({ isolated: category, keyOnly: category })
        .mockResolvedValueOnce({
            operation: "NEIGHBORS",
            data: {
                nodeList: [],
                statementList: [],
                pagination: { hasNextPage: true, nextCursor: "42-1" },
            },
        })
        .mockResolvedValueOnce({
            nodeList: [],
            statementList: [],
            pagination: { hasNextPage: false, nextCursor: null },
        })
// L19
vi
        .fn()
        .mockResolvedValueOnce({ isolated: category, keyOnly: category })
        .mockResolvedValueOnce({
            operation: "NEIGHBORS",
            data: {
                nodeList: [],
                statementList: [],
                pagination: { hasNextPage: true, nextCursor: "42-1" },
            },
        })
// L19
vi
        .fn()
        .mockResolvedValueOnce({ isolated: category, keyOnly: category })
// L19
vi
        .fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L46
expect(root.pages[0].isolated).toEqual(category)
// L50
expect(result.hasNextPage).toBe(false)
// L51
expect(request).toHaveBeenLastCalledWith({
        operation: "NEIGHBORS",
        conceptId: "a",
        cursor: "42-1",
    })
// L56
expect(result.data?.pages).toHaveLength(2)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L19　無法靜態確認 request 的值

```ts
vi
        .fn()
        .mockResolvedValueOnce({ isolated: category, keyOnly: category })
        .mockResolvedValueOnce({
            operation: "NEIGHBORS",
            data: {
                nodeList: [],
                statementList: [],
                pagination: { hasNextPage: true, nextCursor: "42-1" },
            },
        })
        .mockResolvedValueOnce({
            nodeList: [],
            statementList: [],
            pagination: { hasNextPage: false, nextCursor: null },
        })
```

- L43　無法靜態確認 query 的值

```ts
TestBed.inject(ConceptQuery)
```

- L44　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L45　無法靜態確認 root 的值

```ts
await client.fetchInfiniteQuery(query.root())
```

- L47　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(client, query.neighbors("a"))
```

- L49　無法靜態確認 result 的值

```ts
await observer.fetchNextPage()
```

<!-- sourceHash 17c24aa113a38cebf70fd38484881473d2422002ab48868be8a83d0231e2cb4d -->

<a id="case-46bdd27e5e727d3c5b4c4e663faf0df9fb1731567bc92ee685a5ea343613130b"></a>

## continues ROOT while only %s has another page

待分析 · frontend/src/entities/concept/query/concept.query.spec.ts#L60 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 60,
    "value": [
      "isolated",
      "keyOnly"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L73
vi
            .fn()
            .mockResolvedValueOnce({
                isolated: category(1, branch === "isolated"),
                keyOnly: category(1, branch === "keyOnly"),
            })
            .mockResolvedValueOnce({
                operation: "ROOT",
                data: {
                    isolated: category(2, false),
                    keyOnly: category(2, false),
                },
            })
// L73
vi
            .fn()
            .mockResolvedValueOnce({
                isolated: category(1, branch === "isolated"),
                keyOnly: category(1, branch === "keyOnly"),
            })
// L73
vi
            .fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L101
expect(observer.getCurrentResult().hasNextPage).toBe(true)
// L103
expect(last.hasNextPage).toBe(false)
// L104
expect(last.data?.pageParams).toEqual([1, 2])
// L105
expect(request).toHaveBeenLastCalledWith({
                operation: "ROOT",
                isolated: { page: 2 },
                keyOnly: { page: 2 },
            })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L73　無法靜態確認 request 的值

```ts
vi
            .fn()
            .mockResolvedValueOnce({
                isolated: category(1, branch === "isolated"),
                keyOnly: category(1, branch === "keyOnly"),
            })
            .mockResolvedValueOnce({
                operation: "ROOT",
                data: {
                    isolated: category(2, false),
                    keyOnly: category(2, false),
                },
            })
```

- L94　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L95　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
            client,
            TestBed.inject(ConceptQuery).root(),
        )
```

- L102　無法靜態確認 last 的值

```ts
await observer.fetchNextPage()
```

<!-- sourceHash e0b1ab2792528ed40525edfba7cec9eee12fa6121fed8e05d947759d7d688276 -->

<a id="case-203e90f65af7ecd4b77c43361708f7e91126b666cea4c95d720d3007dea7ab01"></a>

## rejects a valid NEIGHBORS envelope returned for ROOT without caching it

待分析 · frontend/src/entities/concept/query/concept.query.spec.ts#L116 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L117
vi.fn().mockResolvedValue({
        operation: "NEIGHBORS",
        data: {
            nodeList: [],
            statementList: [],
            pagination: { hasNextPage: false, nextCursor: null },
        },
    })
// L117
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L135
expect(client.fetchInfiniteQuery(root)).rejects.toThrow(
        "ROOT 回應類型不符",
    )
// L138
expect(client.getQueryData(root.queryKey)).toBeUndefined()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L117　無法靜態確認 request 的值

```ts
vi.fn().mockResolvedValue({
        operation: "NEIGHBORS",
        data: {
            nodeList: [],
            statementList: [],
            pagination: { hasNextPage: false, nextCursor: null },
        },
    })
```

- L133　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L134　無法靜態確認 root 的值

```ts
TestBed.inject(ConceptQuery).root()
```

<!-- sourceHash 54646c938e1a817f9c09f1f681ed1c2f7a9fd12a9bbe5c72fee970d775b48161 -->

<a id="case-05d20d68a163d633efc436d9a93f7b4071f68ae953e734922a0da7a0a1c5648a"></a>

## retains the search filter on page two without overwriting a finite list or another term

待分析 · frontend/src/entities/concept/query/concept.query.spec.ts#L142 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "filter",
    "line": 163,
    "value": {
      "search": "alpha",
      "showDeleted": false
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L143
vi.fn(async ({ page }: { page: number }) => ({
        conceptList: [],
        pagination: {
            page,
            pageSize: 30,
            total: 31,
            totalPage: 2,
            hasNextPage: page === 1,
        },
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L172
expect(request.mock.calls.map(([body]) => body)).toEqual([
            { ...filter, page: 1 },
            { ...filter, page: 2 },
        ])
// L176
expect(last.hasNextPage).toBe(false)
// L177
expect(client.getQueryData(finite.queryKey)).toBeUndefined()
// L178
expect(
            client.getQueryData(
                query.infiniteList({ ...filter, search: "beta" }).queryKey,
            ),
        ).toBeUndefined()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L143　無法靜態確認 request 的值

```ts
vi.fn(async ({ page }: { page: number }) => ({
        conceptList: [],
        pagination: {
            page,
            pageSize: 30,
            total: 31,
            totalPage: 2,
            hasNextPage: page === 1,
        },
    }))
```

- L161　無法靜態確認 query 的值

```ts
TestBed.inject(ConceptQuery)
```

- L162　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L164　無法靜態確認 finite 的值

```ts
query.list(filter)
```

- L165　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteList(filter),
    )
```

- L171　無法靜態確認 last 的值

```ts
await observer.fetchNextPage()
```
