# frontend/src/entities/archive/query/archive-collection.query.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　19 / 0 / 19 / 0 / 145

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　LIST_ARCHIVE、archive cursor prefetch、archive collection cache lifetime

### 匯入與環境依賴

```ts
import { HttpErrorResponse } from "@angular/common/http";
import { TestBed } from "@angular/core/testing";
import { InfiniteQueryObserver, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import type { PostApiV1ArchiveQueryBody } from "#app/shared/api/model"; // frontend/src/shared/api/model/index.ts
import { SseBrokerService } from "#app/shared/services/sse-broker.service"; // frontend/src/shared/services/sse-broker.service.ts
import { ArchiveSync } from "../sync/archive.sync"; // frontend/src/entities/archive/sync/archive.sync.ts
import { archiveQueryKey } from "./archive.key"; // frontend/src/entities/archive/query/archive.key.ts
import { ArchiveCollectionQuery } from "./archive-collection.query"; // frontend/src/entities/archive/query/archive-collection.query.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash cb8ec2be7cacd059b553b915fbf8f0be479c1b08cf7287399fb7837806c85ef6 -->

<a id="case-b4fcbfcdf149a3e1dc0be6d2ca5e1ff95a7db6186e3223c14737b516dec236dc"></a>

## LIST_ARCHIVE › resets evicted cursors and both prefetch directions only for the reordered parent

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L68 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L77
request
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
            .mockResolvedValueOnce(createPage(null, "old-next"))
            .mockResolvedValueOnce(createPage("old-prev", null))
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
            .mockResolvedValueOnce(createPage(null, "new-next"))
            .mockResolvedValueOnce(createPage("new-prev", null))
// L77
request
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
            .mockResolvedValueOnce(createPage(null, "old-next"))
            .mockResolvedValueOnce(createPage("old-prev", null))
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
            .mockResolvedValueOnce(createPage(null, "new-next"))
// L77
request
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
            .mockResolvedValueOnce(createPage(null, "old-next"))
            .mockResolvedValueOnce(createPage("old-prev", null))
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
// L77
request
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
            .mockResolvedValueOnce(createPage(null, "old-next"))
            .mockResolvedValueOnce(createPage("old-prev", null))
            .mockResolvedValueOnce(createPage("second", null))
// L77
request
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
            .mockResolvedValueOnce(createPage(null, "old-next"))
            .mockResolvedValueOnce(createPage("old-prev", null))
// L77
request
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
            .mockResolvedValueOnce(createPage(null, "old-next"))
// L77
request
            .mockResolvedValueOnce(createPage("second", null))
            .mockResolvedValueOnce(createPage("third", "back"))
// L77
request
            .mockResolvedValueOnce(createPage("second", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L90
expect(observer.getCurrentResult().data?.pageParams).toEqual(["second"])
// L92
expect(observer.getCurrentResult().data?.pageParams).toEqual([null])
// L94
expect(calls()).toEqual([null, "second", "third", "back", null, "second", "third", "back"])
// L95
expect(client.getQueryData(otherKey)).toBe(previous)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L69　無法靜態確認 { request, observer, client, query } 的值

```ts
createObserver(1, 1)
```

- L70　無法靜態確認 otherKey 的值

```ts
query.infiniteCollection(
            { scope: { type: "PARENT", parentId: "other" } },
            1,
        ).queryKey
```

- L75　無法靜態確認 previous 的值

```ts
client.getQueryData(otherKey)
```

- L86　無法靜態確認 stop 的值

```ts
observer.subscribe(() => {})
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 7685a513b173a6eef0888d8914c8f440d8aa358f741bd7041879818d6658ebbd -->

<a id="case-c064d28b22066be76ec4bd3f4e507f8da3a6407a86a3242ece1c6dba2e17ba60"></a>

## LIST_ARCHIVE › uses server boundaries and preserves opaque cursors in both directions

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L102 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L104
request
            .mockResolvedValueOnce(createPage("next/+", null))
            .mockResolvedValueOnce(createPage(null, "prev="))
            .mockResolvedValueOnce(createPage("next/+", null))
// L104
request
            .mockResolvedValueOnce(createPage("next/+", null))
            .mockResolvedValueOnce(createPage(null, "prev="))
// L104
request
            .mockResolvedValueOnce(createPage("next/+", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L109
expect(observer.getCurrentResult().hasPreviousPage).toBe(false)
// L111
expect(last.hasNextPage).toBe(false)
// L112
expect(last.hasPreviousPage).toBe(true)
// L113
expect(last.data?.pages).toHaveLength(1)
// L114
expect(last.data?.pages[0].pagination.total).toBe(2)
// L116
expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "next/+",
            "prev=",
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L103　無法靜態確認 { request, observer } 的值

```ts
createObserver()
```

- L110　無法靜態確認 last 的值

```ts
await observer.fetchNextPage()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 26dd679f0fcb1954c53dad10d3550fb502c73543ea04ae4a00fb3824939b45cb -->

<a id="case-dc447ce3b84c0136ccd3e4699ae8c3190885d708f4bbdedb010c799b9a78d747"></a>

## LIST_ARCHIVE › restores the evicted first page from the leading cursor

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L123 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L126
request.mockResolvedValueOnce(
                createPage(
                    index === 5 ? null : `next${index}`,
                    index === 0 ? null : `back${index}`,
                    6,
                ),
            )
// L134
request.mockResolvedValueOnce(createPage("new", null, 6))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L137
expect(observer.getCurrentResult().hasPreviousPage).toBe(true)
// L139
expect(request.mock.calls.at(-1)?.[0].query.cursor).toBe("back1")
// L140
expect(result.data?.pages).toHaveLength(5)
// L141
expect(result.hasPreviousPage).toBe(false)
// L142
expect(result.hasNextPage).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L124　無法靜態確認 { request, observer } 的值

```ts
createObserver(5)
```

- L125　可變測資

```ts
index = 0
```

- L136　可變測資

```ts
index = 0
```

- L138　無法靜態確認 result 的值

```ts
await observer.fetchPreviousPage()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash a40e2eda294a06b05b0e488d35074302a67ff7e03a373c92a05198d6a23f9308 -->

<a id="case-4c1745a19e5ef3f2f9123ed61331f80159de72f91cc2c27f007a62b7d286df35"></a>

## LIST_ARCHIVE › rebuilds a stale window after a revision change during invalidation

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L145 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L147
request
            .mockResolvedValueOnce(createPage("next", null))
            .mockResolvedValueOnce(createPage(null, "back"))
            .mockRejectedValueOnce(
                new HttpErrorResponse({ status: 409, error: "CURSOR_STALE" }),
            )
            .mockResolvedValueOnce(createPage(null, null, 0))
// L147
request
            .mockResolvedValueOnce(createPage("next", null))
            .mockResolvedValueOnce(createPage(null, "back"))
            .mockRejectedValueOnce(
                new HttpErrorResponse({ status: 409, error: "CURSOR_STALE" }),
            )
// L147
request
            .mockResolvedValueOnce(createPage("next", null))
            .mockResolvedValueOnce(createPage(null, "back"))
// L147
request
            .mockResolvedValueOnce(createPage("next", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L159
expect(
                observer.getCurrentResult().data?.pages[0].pagination.total,
            ).toBe(0)
// L163
expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "next",
            "next",
            null,
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L146　無法靜態確認 { request, client, observer } 的值

```ts
createObserver()
```

- L154　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 548035b5791aa3a4eacdeb3075a87cee47b715c01362ad370ba30d29e860303c -->

<a id="case-adb1846b228dbf7d2ffdd90771d73f23d053d76d2fec37805bf4a9cc4be4658d"></a>

## LIST_ARCHIVE › resets a failed cursor once (%i)

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L172 列 5 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 172,
    "value": [
      [
        409,
        "CURSOR_STALE"
      ],
      [
        400,
        "INVALID_CURSOR"
      ]
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L177
request
            .mockResolvedValueOnce(createPage("next", null))
            .mockRejectedValueOnce(new HttpErrorResponse({ status, error }))
            .mockRejectedValueOnce(new HttpErrorResponse({ status, error }))
// L177
request
            .mockResolvedValueOnce(createPage("next", null))
            .mockRejectedValueOnce(new HttpErrorResponse({ status, error }))
// L177
request
            .mockResolvedValueOnce(createPage("next", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L185
expect(observer.getCurrentResult().isError).toBe(true)
// L187
expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "next",
            null,
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L176　無法靜態確認 { request, observer } 的值

```ts
createObserver()
```

- L181　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 913d854258c670b1ab87c90359004dc3c405442aea6e1b208d647e2b82c0eca3 -->

<a id="case-b6dac1ad018da6e51ad9f31011369125b6de6cfdd7d605d1340d0003c73f2fea"></a>

## LIST_ARCHIVE › isolates changed filters and refreshes active results on archive invalidation

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L195 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "filter",
    "line": 202,
    "value": {
      "scope": {
        "type": "PARENT",
        "parentId": "11111111-1111-4111-8111-111111111111"
      },
      "search": "abc",
      "archiveType": [
        "WORK"
      ],
      "sort": [
        {
          "field": "name",
          "direction": "desc"
        }
      ]
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L197
request.mockResolvedValue(createPage(null, null, 0))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L201
expect(request).toHaveBeenCalledTimes(2)
// L214
expect(request).toHaveBeenLastCalledWith({
            query: { ...filter, type: "LIST_ARCHIVE", cursor: null },
        })
// L217
expect(result.hasPreviousPage || result.hasNextPage).toBe(false)
// L218
expect(result.data?.pages[0].pagination.total).toBe(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L196　無法靜態確認 { request, client, observer, query } 的值

```ts
createObserver()
```

- L198　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L213　無法靜態確認 result 的值

```ts
observer.getCurrentResult()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash e66ba4184c7c2fdbfa176d9aa9605377610cb3fcbf9ea33fdfbe64092b4300cc -->

<a id="case-9f92630bed216dd33f9a64f34d6be7540abcf49c2a0924f53f39aef75bd8913c"></a>

## archive cursor prefetch › isolates a late preload when only sort priority changes, even with identical cursors

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L224 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "filter",
    "line": 226,
    "value": {
      "scope": {
        "type": "ROOT"
      },
      "sort": [
        {
          "field": "name",
          "direction": "asc"
        },
        {
          "field": "updatedAt",
          "direction": "desc"
        }
      ]
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L241
request
            .mockResolvedValueOnce(createPage("shared", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    resolveOld = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("shared", null))
            .mockResolvedValueOnce(createPage(null, "fresh"))
// L241
request
            .mockResolvedValueOnce(createPage("shared", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    resolveOld = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("shared", null))
// L241
request
            .mockResolvedValueOnce(createPage("shared", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    resolveOld = resolve;
                }),
            )
// L241
request
            .mockResolvedValueOnce(createPage("shared", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L236
expect(original.queryKey).not.toEqual(replacement.queryKey)
// L237
expect(query.collection(filter).queryKey).not.toEqual(
            query.collection(reversed).queryKey,
        )
// L261
expect(result.data?.pages.at(-1)?.pagination.previousCursor).toBe(
                "fresh",
            )
// L264
expect(
                request.mock.calls.map(([{ query }]) => [
                    query.sort,
                    query.cursor,
                ]),
            ).toEqual([
                [filter.sort, null],
                [filter.sort, "shared"],
                [reversed.sort, null],
                [reversed.sort, "shared"],
            ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L225　無法靜態確認 { client, request, observer, query } 的值

```ts
createObserver(5, 2)
```

- L233　無法靜態確認 reversed 的值

```ts
{ ...filter, sort: [...filter.sort].reverse() }
```

- L234　無法靜態確認 original 的值

```ts
query.infiniteCollection(filter, 5, 2)
```

- L235　無法靜態確認 replacement 的值

```ts
query.infiniteCollection(reversed, 5, 2)
```

- L252　無法靜態確認 stop 的值

```ts
observer.subscribe(() => {})
```

- L255　無法靜態確認 pending 的值

```ts
observer.fetchNextPage({ cancelRefetch: false })
```

- L260　無法靜態確認 result 的值

```ts
await observer.fetchNextPage()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 23d001a20ac80d89f18b2446c8d7927ea9d9307e1c3dc5fdda578ea2b1d0c00a -->

<a id="case-eda1d8cbdf1cb54ee5f66af665e69c6250f24419100478d78d87b3363b77e6b3"></a>

## archive cursor prefetch › walks two pages per edge without moving the window and reuses both directions after eviction

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L281 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L294
request.mockImplementation(async ({ query }) =>
            pageMap.get(query.cursor ?? null),
        )
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L302
expect(getCursorList()).toEqual([null, "B", "C"])
// L304
expect(observer.getCurrentResult().data?.pageParams).toEqual([null])
// L305
expect(observer.getCurrentResult().hasPreviousPage).toBe(false)
// L309
expect(getCursorList()).toContain("backAgain")
// L310
expect(getCursorList()).toContain("F")
// L311
expect(observer.getCurrentResult().data?.pageParams).toEqual([
            "C",
            "D",
        ])
// L315
expect(observer.getCurrentResult().data?.pages).toEqual([
            pageMap.get("C")?.data,
            pageMap.get("D")?.data,
        ])
// L321
expect(result.data?.pageParams).toEqual(["backB", "C"])
// L322
expect(getCursorList().slice(before)).not.toContain("backB")
// L324
expect(first.data?.pageParams).toEqual(["backAgain", "backB"])
// L325
expect(getCursorList().slice(before)).not.toContain("backAgain")
// L326
expect(first.hasPreviousPage).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L282　無法靜態確認 { request, observer } 的值

```ts
createObserver(2, 2)
```

- L283　無法靜態確認 pageMap 的值

```ts
new Map([
            [null, createPage("B", null, 6)],
            ["B", createPage("C", "backA", 6)],
            ["C", createPage("D", "backB", 6)],
            ["D", createPage("E", "backC", 6)],
            ["E", createPage("F", "backD", 6)],
            ["F", createPage(null, "backE", 6)],
            ["backB", createPage("C", "backAgain", 6)],
            ["backAgain", createPage("B", null, 6)],
            ["backA", createPage("B", null, 6)],
        ])
```

- L297　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L319　無法靜態確認 before 的值

```ts
getCursorList().length
```

- L320　無法靜態確認 result 的值

```ts
await observer.fetchPreviousPage()
```

- L323　無法靜態確認 first 的值

```ts
await observer.fetchPreviousPage()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash bbd897ff2d853ea84476db6163a2c9505b80bca3aa537bd9b8cf79c178153af2 -->

<a id="case-4cd7f81024ce1e45c486dacbe056a02ee1a4d36f89b9ad832f7cf9b13df38253"></a>

## archive cursor prefetch › shares a pending request and stops at the last page

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L330 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L333
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    resolvePage = resolve;
                }),
            )
// L333
request
            .mockResolvedValueOnce(createPage("B", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L342
expect(request).toHaveBeenCalledTimes(2)
// L344
expect(observer.getCurrentResult().data?.pages).toHaveLength(1)
// L347
expect(last.hasNextPage).toBe(false)
// L348
expect(last.data?.pageParams).toEqual([null, "B"])
// L349
expect(request).toHaveBeenCalledTimes(2)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L331　無法靜態確認 { request, observer } 的值

```ts
createObserver(5, 2)
```

- L340　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L343　無法靜態確認 pending 的值

```ts
observer.fetchNextPage({ cancelRefetch: false })
```

- L346　無法靜態確認 last 的值

```ts
await pending
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 892fb3c195f373a01197cb7263307c2c0b975c007ac965eff93504fa39cd0918 -->

<a id="case-34606cb374c2c567760d98d8289adaade04133432c458837172e02f0f00e63dc"></a>

## archive cursor prefetch › discards delayed results across parent, sort, filter and revision changes

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L353 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L356
request
            .mockResolvedValueOnce(createPage("shared", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishOld = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("shared", null))
            .mockResolvedValueOnce(createPage(null, "fresh"))
            .mockResolvedValueOnce(createPage("shared", null))
            .mockResolvedValueOnce(createPage(null, "newRevision"))
// L356
request
            .mockResolvedValueOnce(createPage("shared", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishOld = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("shared", null))
            .mockResolvedValueOnce(createPage(null, "fresh"))
            .mockResolvedValueOnce(createPage("shared", null))
// L356
request
            .mockResolvedValueOnce(createPage("shared", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishOld = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("shared", null))
            .mockResolvedValueOnce(createPage(null, "fresh"))
// L356
request
            .mockResolvedValueOnce(createPage("shared", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishOld = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("shared", null))
// L356
request
            .mockResolvedValueOnce(createPage("shared", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishOld = resolve;
                }),
            )
// L356
request
            .mockResolvedValueOnce(createPage("shared", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L391
expect(result.data?.pages.at(-1)?.pagination.previousCursor).toBe(
            "newRevision",
        )
// L394
expect(request).toHaveBeenCalledTimes(6)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L354　無法靜態確認 { client, request, observer, query } 的值

```ts
createObserver(5, 2)
```

- L367　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L390　無法靜態確認 result 的值

```ts
await observer.fetchNextPage()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash d2daa21aa0708c21652db39110748a37ec9dfcbb31c329c1e8208c69d13a0a58 -->

<a id="case-613d3634808d482575e8f15c56ad3f1a431aa8f3c49fc8e6b0d8fc7dce222f53"></a>

## archive cursor prefetch › keeps speculative errors out of the window and recovers a stale cursor on demand

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L398 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L400
request
            .mockResolvedValueOnce(createPage("old", null))
            .mockRejectedValueOnce(
                new HttpErrorResponse({ status: 409, error: "CURSOR_STALE" }),
            )
            .mockResolvedValueOnce(createPage(null, null, 0))
// L400
request
            .mockResolvedValueOnce(createPage("old", null))
            .mockRejectedValueOnce(
                new HttpErrorResponse({ status: 409, error: "CURSOR_STALE" }),
            )
// L400
request
            .mockResolvedValueOnce(createPage("old", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L408
expect(observer.getCurrentResult().isSuccess).toBe(true)
// L409
expect(
            observer.getCurrentResult().data?.pages[0].pagination.total,
        ).toBe(2)
// L414
expect(
                observer.getCurrentResult().data?.pages[0].pagination.total,
            ).toBe(0)
// L418
expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "old",
            null,
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L399　無法靜態確認 { request, observer } 的值

```ts
createObserver(5, 2)
```

- L406　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 80c5aad19c8773c88f3a19b82b5cd36d515f402f68b90c8410c5609236c4a22e -->

<a id="case-eb729b1912986dab5d14b694983eeeba99c304ba29c598af587efadc35c8b415"></a>

## archive cursor prefetch › retries an expired speculative entry through the API

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L426 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L428
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "old"))
            .mockResolvedValueOnce(createPage(null, "fresh"))
// L428
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "old"))
// L428
request
            .mockResolvedValueOnce(createPage("B", null))
// L434
vi
            .spyOn(Date, "now")
            .mockReturnValue(Date.now() + 90_000)
// L434
vi
            .spyOn(Date, "now")
// L444
clock.mockRestore()
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L439
expect(result.data?.pages.at(-1)?.pagination.previousCursor).toBe(
                "fresh",
            )
// L442
expect(request).toHaveBeenCalledTimes(3)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L427　無法靜態確認 { request, observer } 的值

```ts
createObserver(5, 2)
```

- L432　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L434　無法靜態確認 clock 的值

```ts
vi
            .spyOn(Date, "now")
            .mockReturnValue(Date.now() + 90_000)
```

- L438　無法靜態確認 result 的值

```ts
await observer.fetchNextPage()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 60ae643a2f2b035b556c1d374523a180b27b196f3e78d14da7f8fd2aa30f96b1 -->

<a id="case-b5487df7c8d7c27bfa07032c271813f1b3d673f56a1a7cfb60edade85060cac7"></a>

## archive cursor prefetch › limits a configured one-page chain and retries a failed preload on demand

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L449 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L451
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockRejectedValueOnce(new Error("offline"))
            .mockResolvedValueOnce(createPage("C", "backA"))
            .mockResolvedValueOnce(createPage("D", "backB"))
// L451
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockRejectedValueOnce(new Error("offline"))
            .mockResolvedValueOnce(createPage("C", "backA"))
// L451
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockRejectedValueOnce(new Error("offline"))
// L451
request
            .mockResolvedValueOnce(createPage("B", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L458
expect(request).toHaveBeenCalledTimes(2)
// L459
expect(observer.getCurrentResult().isSuccess).toBe(true)
// L461
expect(result.data?.pageParams).toEqual([null, "B"])
// L462
expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "B",
            "B",
            "C",
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L450　無法靜態確認 { request, observer } 的值

```ts
createObserver(5, 1)
```

- L456　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L460　無法靜態確認 result 的值

```ts
await observer.fetchNextPage()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 1641faf4d96da2b354b17878b472f8fc81f333ef8689ccc59717fde8a8ca16dc -->

<a id="case-17f1b90745fff943c6558e425a5522417bf5e7b542a8be74200c58501b6ff7d0"></a>

## archive cursor prefetch › isolates an in-flight foreground cache hit when the revision is invalidated

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L471 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L474
request
            .mockResolvedValueOnce(createPage("old", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    resolvePage = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage(null, null, 0))
// L474
request
            .mockResolvedValueOnce(createPage("old", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    resolvePage = resolve;
                }),
            )
// L474
request
            .mockResolvedValueOnce(createPage("old", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L488
expect(observer.getCurrentResult().data?.pageParams).toEqual([null])
// L489
expect(
            observer.getCurrentResult().data?.pages[0].pagination.total,
        ).toBe(0)
// L492
expect(request).toHaveBeenCalledTimes(3)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L472　無法靜態確認 { request, observer, client } 的值

```ts
createObserver(5, 2)
```

- L482　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L484　無法靜態確認 pending 的值

```ts
observer.fetchNextPage({ cancelRefetch: false })
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 6e10b21dfe0c4fff1c58a13c3d19501b4672ec7c053a37f692930a96f6098ebd -->

<a id="case-dccac83d5c22cd386a6252ac4a04879d754864c2d4d20335b748303c7b94a138"></a>

## archive collection cache lifetime › shares identical filters but isolates finite lists, window sizes and parent scopes

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L498 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "filter",
    "line": 500,
    "value": {
      "scope": {
        "type": "ROOT"
      },
      "pageSize": 30
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L521
expect(client.getQueryData(same.queryKey)?.pages).toHaveLength(1)
// L528
expect(client.getQueryData(key)).toBeUndefined()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L499　無法靜態確認 { client, query } 的值

```ts
createObserver()
```

- L501　無法靜態確認 original 的值

```ts
query.infiniteCollection(filter, 5, 2)
```

- L502　無法靜態確認 same 的值

```ts
query.infiniteCollection(
            { pageSize: 30, scope: { type: "ROOT" } },
            5,
            0,
        )
```

- L507　無法靜態確認 other 的值

```ts
query.infiniteCollection(
            {
                ...filter,
                scope: { type: "PARENT", parentId: "parent" },
            },
            5,
            2,
        )
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 1c01b03af34c4482f6e8b7e4c5a391ba105f7d9d7223a314239e1f6536e5ae7b -->

<a id="case-af47262806f32f15c942e1af6111cbaef56adacdae5ccb113ed34edb7c02e39d"></a>

## archive collection cache lifetime › stops both preload chains on removal and cannot repopulate a new query with old results

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L532 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L536
request
            .mockResolvedValueOnce(createPage("B", "A"))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishForward = resolve;
                }),
            )
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishBackward = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "fresh"))
// L536
request
            .mockResolvedValueOnce(createPage("B", "A"))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishForward = resolve;
                }),
            )
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishBackward = resolve;
                }),
            )
            .mockResolvedValueOnce(createPage("B", null))
// L536
request
            .mockResolvedValueOnce(createPage("B", "A"))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishForward = resolve;
                }),
            )
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishBackward = resolve;
                }),
            )
// L536
request
            .mockResolvedValueOnce(createPage("B", "A"))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishForward = resolve;
                }),
            )
// L536
request
            .mockResolvedValueOnce(createPage("B", "A"))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L553
expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "B",
            "A",
        ])
// L559
expect(
            client.getQueryCache().findAll({ queryKey: archiveQueryKey }),
        ).toHaveLength(0)
// L582
expect(result.data?.pages.at(-1)?.pagination.previousCursor).toBe(
                "fresh",
            )
// L585
expect(
                request.mock.calls.map(([body]) => body.query.cursor),
            ).toEqual([null, "B", "A", null, "B"])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L533　無法靜態確認 { request, observer, client, query } 的值

```ts
createObserver(5, 2)
```

- L551　無法靜態確認 unsubscribe 的值

```ts
observer.subscribe(() => {})
```

- L565　無法靜態確認 replacement 的值

```ts
new InfiniteQueryObserver(
            client,
            query.infiniteCollection(
                {
                    scope: { type: "ROOT" },
                    pageSize: 1,
                },
                5,
                2,
            ),
        )
```

- L576　無法靜態確認 stop 的值

```ts
replacement.subscribe(() => {})
```

- L581　無法靜態確認 result 的值

```ts
await replacement.fetchNextPage()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 60a9739948a848e380028ce2f4c75c81d7fd5fe32146f6dfd7fee085fd08daa0 -->

<a id="case-505666c239a4473e7276c9b0122678108a462b5ba54a091e5a4f760a8fc82808"></a>

## archive collection cache lifetime › keeps a shared preload alive until the last observer leaves

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L594 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L608
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    complete = resolve;
                }),
            )
// L608
request
            .mockResolvedValueOnce(createPage("B", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L622
expect((await pending).data?.pageParams).toEqual([null, "B"])
// L623
expect(request).toHaveBeenCalledTimes(2)
// L627
expect(
                client.getQueryCache().findAll({ queryKey: archiveQueryKey }),
            ).toHaveLength(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L595　無法靜態確認 { request, observer, client, query } 的值

```ts
createObserver(5, 2)
```

- L596　無法靜態確認 other 的值

```ts
new InfiniteQueryObserver(
            client,
            query.infiniteCollection(
                {
                    scope: { type: "ROOT" },
                    pageSize: 1,
                },
                5,
                2,
            ),
        )
```

- L615　無法靜態確認 stopFirst 的值

```ts
observer.subscribe(() => {})
```

- L616　無法靜態確認 stopSecond 的值

```ts
other.subscribe(() => {})
```

- L620　無法靜態確認 pending 的值

```ts
other.fetchNextPage({ cancelRefetch: false })
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash c5aa611bec6226e88ed79a4ab2edf430d96bdba7f5e562376c2dc73e1f59f5ec -->

<a id="case-8f7bc8e88fd0e34fdd1bde987bb251084a3008878a648534ebbfe1a9bb5ace09"></a>

## archive collection cache lifetime › discards speculative data after a manual cache replacement even if cursors match

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L633 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L635
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "old"))
            .mockResolvedValueOnce(createPage(null, "fresh"))
// L635
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "old"))
// L635
request
            .mockResolvedValueOnce(createPage("B", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L648
expect(result.data?.pages[0].pagination.total).toBe(7)
// L649
expect(result.data?.pages[1].pagination.previousCursor).toBe(
                "fresh",
            )
// L652
expect(request).toHaveBeenCalledTimes(3)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L634　無法靜態確認 { request, observer, client } 的值

```ts
createObserver(5, 1)
```

- L639　無法靜態確認 stop 的值

```ts
observer.subscribe(() => {})
```

- L647　無法靜態確認 result 的值

```ts
await observer.fetchNextPage()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```

<!-- sourceHash 20b7de357cbc4d9da0051ae1fef0c270204b36b0db6c5eba7a3ad379e46c9885 -->

<a id="case-fd4d33cf026e25230d90ecbf287d35fe7c0f63bf97dad99b2dad41d3062f8810"></a>

## archive collection cache lifetime › keeps the current page on a failed PREVIOUS request and retries the same cursor

待分析 · frontend/src/entities/archive/query/archive-collection.query.spec.ts#L658 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L34、L13

### Mock 設定

```ts
// L660
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "A"))
            .mockRejectedValueOnce(new Error("offline"))
            .mockResolvedValueOnce(createPage("B", null))
// L660
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "A"))
            .mockRejectedValueOnce(new Error("offline"))
// L660
request
            .mockResolvedValueOnce(createPage("B", null))
            .mockResolvedValueOnce(createPage(null, "A"))
// L660
request
            .mockResolvedValueOnce(createPage("B", null))
// L37
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
// L43
vi.fn()
// L43
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L669
expect(failure.isFetchPreviousPageError).toBe(true)
// L670
expect(failure.data?.pageParams).toEqual(["B"])
// L673
expect(retry.isSuccess).toBe(true)
// L674
expect(retry.data?.pageParams).toEqual(["A"])
// L675
expect(request.mock.calls.map(([body]) => body.query.cursor)).toEqual([
            null,
            "B",
            "A",
            "A",
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L659　無法靜態確認 { request, observer } 的值

```ts
createObserver(1)
```

- L668　無法靜態確認 failure 的值

```ts
await observer.fetchPreviousPage()
```

- L672　無法靜態確認 retry 的值

```ts
await observer.fetchPreviousPage()
```

- L35　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L37　無法靜態確認 request 的值

```ts
vi.fn<(body: PostApiV1ArchiveQueryBody) => Promise<unknown>>()
```

- L52　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveCollectionQuery)
```

- L53　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(
        client,
        query.infiniteCollection(
            {
                scope: { type: "ROOT" },
                pageSize: 1,
            },
            maxPages,
            prefetchPageCount,
        ),
    )
```
