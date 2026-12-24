# frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　10 / 0 / 10 / 0 / 82

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　archive preview model、preview wheel at the first file、preview cursor window、preview boundaries and replacement

### 匯入與環境依賴

```ts
import { signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { ArchiveApi, type ArchiveScope } from "../../api/archive.api"; // frontend/src/entities/archive/api/archive.api.ts
import type { ArchiveListItem } from "../../model/archive.schema"; // frontend/src/entities/archive/model/archive.schema.ts
import { archivePreviewConfig } from "../../query/archive-preview.query"; // frontend/src/entities/archive/query/archive-preview.query.ts
import { injectArchivePreviewModel } from "./archive-preview.model"; // frontend/src/entities/archive/ui/archive-item/archive-preview.model.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 6a47161172cfebab25e8a351f47a418bf91589543ceafdfd570fef569af5d2f3 -->

<a id="case-ad8ee05762cf51632aa4df961b141765d2854490780a41d3ae7fb5c4e144a1fa"></a>

## archive preview model › keeps cover and preview errors independent and scoped to the failed file

待分析 · frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts#L59 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L39、L11

### Mock 設定

```ts
// L42
vi.fn()
// L43
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L64
expect(preview.canNavigate()).toBe(false)
// L66
expect(preview.coverUrl()).toBeNull()
// L67
expect(preview.url()).toBe("/api/v1/raw/file")
// L69
expect(preview.url()).toBeNull()
// L72
expect(preview.coverUrl()).toBe("/api/v1/raw/replacement")
// L73
expect(preview.url()).toBe("/api/v1/raw/replacement")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L60　無法靜態確認 { item, preview } 的值

```ts
createPreviewModel(
            createItem("archive", "file"),
        )
```

- L40　無法靜態確認 item 的值

```ts
signal(initialItem)
```

- L41　無法靜態確認 scope 的值

```ts
signal<ArchiveScope | undefined>(undefined)
```

- L42　無法靜態確認 query 的值

```ts
vi.fn()
```

- L43　無法靜態確認 getCover 的值

```ts
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

- L52　無法靜態確認 preview 的值

```ts
TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope),
    )
```

<!-- sourceHash 6c90cfd18e74bc6525683e2245a19a02a517bef928746414893b8629abff2409 -->

<a id="case-b7ad26fa6318f9f9b2a522575f28df23173e2a2f2f17f094e7f23296a4579862"></a>

## archive preview model › skips duplicate pages, wraps around and stops switching after close

待分析 · frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts#L76 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L39、L11、L28

### Mock 設定

```ts
// L80
query
            .mockResolvedValueOnce(createPage("first", "next"))
            .mockResolvedValueOnce(createPage("first", "last"))
            .mockResolvedValueOnce(createPage("second"))
// L80
query
            .mockResolvedValueOnce(createPage("first", "next"))
            .mockResolvedValueOnce(createPage("first", "last"))
// L80
query
            .mockResolvedValueOnce(createPage("first", "next"))
// L42
vi.fn()
// L43
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L86
expect(preview.coverUrl()).toBe("/api/v1/raw/cover")
// L90
expect(preview.canNavigate()).toBe(true)
// L93
expect(preview.name()).toBe("second")
// L95
expect(preview.name()).toBe("first")
// L97
expect(preview.name()).toBe("second")
// L100
expect(preview.canNavigate()).toBe(false)
// L102
expect(preview.name()).toBe("second")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L77　無法靜態確認 { preview, query } 的值

```ts
createPreviewModel(
            createItem("collection", null),
        )
```

- L40　無法靜態確認 item 的值

```ts
signal(initialItem)
```

- L41　無法靜態確認 scope 的值

```ts
signal<ArchiveScope | undefined>(undefined)
```

- L42　無法靜態確認 query 的值

```ts
vi.fn()
```

- L43　無法靜態確認 getCover 的值

```ts
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

- L52　無法靜態確認 preview 的值

```ts
TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope),
    )
```

<!-- sourceHash 6806715003785fd98fed1d2f014142c8f852067291efe70829def8ae3d1ebb1b -->

<a id="case-54e5f403a3c734885717081241639c95c7be50362d3eb13faff11651bf2ff615"></a>

## preview wheel at the first file › preloads two pages and wraps from file 1 to file 97, skipping a trailing empty file

待分析 · frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts#L107 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L39、L11、L28

### Mock 設定

```ts
// L126
query
            .mockResolvedValueOnce(createFilePage(1, 30, "second"))
            .mockResolvedValueOnce(createFilePage(31, 30, "third"))
            .mockResolvedValueOnce(createFilePage(61, 30, "last"))
            .mockResolvedValueOnce(lastPage)
// L126
query
            .mockResolvedValueOnce(createFilePage(1, 30, "second"))
            .mockResolvedValueOnce(createFilePage(31, 30, "third"))
            .mockResolvedValueOnce(createFilePage(61, 30, "last"))
// L126
query
            .mockResolvedValueOnce(createFilePage(1, 30, "second"))
            .mockResolvedValueOnce(createFilePage(31, 30, "third"))
// L126
query
            .mockResolvedValueOnce(createFilePage(1, 30, "second"))
// L42
vi.fn()
// L43
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L133
expect(preview.coverUrl()).toBe("/api/v1/raw/cover")
// L137
expect(query).toHaveBeenCalledTimes(3)
// L138
expect(preview.name()).toBe("1")
// L140
expect(preview.name()).toBe("97")
// L141
expect(preview.url()).toBe("/api/v1/raw/97")
// L143
expect(preview.name()).toBe("96")
// L146
expect(preview.name()).toBe("1")
// L147
expect(query.mock.calls.map(([, cursor]) => cursor)).toEqual([
            null,
            "second",
            "third",
            "last",
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L108　無法靜態確認 { preview, query } 的值

```ts
createPreviewModel(
            createItem("collection", null),
        )
```

- L116　無法靜態確認 page 的值

```ts
createPage("file", cursor)
```

- L118　無法靜態確認 id 的值

```ts
String(start + index)
```

- L124　無法靜態確認 lastPage 的值

```ts
createFilePage(91, 7, null)
```

- L40　無法靜態確認 item 的值

```ts
signal(initialItem)
```

- L41　無法靜態確認 scope 的值

```ts
signal<ArchiveScope | undefined>(undefined)
```

- L42　無法靜態確認 query 的值

```ts
vi.fn()
```

- L43　無法靜態確認 getCover 的值

```ts
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

- L52　無法靜態確認 preview 的值

```ts
TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope),
    )
```

<!-- sourceHash b3c67fe75dbff8f4d9a4f9efd7be8191ca94669f5eab739e3b4de38ea3f758d9 -->

<a id="case-77842128f0c24800b5d52c17c8d06b505e159728a1d7dc3a5edf2f1ce0a566e3"></a>

## preview wheel at the first file › shares an outstanding preload and cancels the wrap after closing and reopening

待分析 · frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts#L155 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L39、L11、L28

### Mock 設定

```ts
// L160
query
            .mockResolvedValueOnce(createPage("first", "next"))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finishPage = resolve;
                }),
            )
// L160
query
            .mockResolvedValueOnce(createPage("first", "next"))
// L42
vi.fn()
// L43
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L169
expect(preview.coverUrl()).toBe("/api/v1/raw/cover")
// L173
expect(query).toHaveBeenCalledTimes(2)
// L179
expect(preview.name()).toBe("first")
// L180
expect(query).toHaveBeenCalledTimes(2)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L156　無法靜態確認 { preview, query } 的值

```ts
createPreviewModel(
            createItem("collection", null),
        )
```

- L174　無法靜態確認 pending 的值

```ts
preview.movePreview(-1)
```

- L40　無法靜態確認 item 的值

```ts
signal(initialItem)
```

- L41　無法靜態確認 scope 的值

```ts
signal<ArchiveScope | undefined>(undefined)
```

- L42　無法靜態確認 query 的值

```ts
vi.fn()
```

- L43　無法靜態確認 getCover 的值

```ts
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

- L52　無法靜態確認 preview 的值

```ts
TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope),
    )
```

<!-- sourceHash 18e879c8f5afea4aa2a4a31386a51c5ed16c462f734ad8841bc5efc9c804f39b -->

<a id="case-97fb6ce84466d69bf40de66ac35cc1137939e1691f003c6e0c78b216534a6676"></a>

## preview cursor window › crosses 30, 60, 90 and evicted pages with depth $forward/$backward

待分析 · frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts#L244 列 5 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 244,
    "value": [
      {
        "forward": 2,
        "backward": 2
      },
      {
        "forward": 0,
        "backward": 0
      },
      {
        "forward": 1,
        "backward": 2
      }
    ]
  },
  {
    "name": "nextList",
    "line": 190,
    "value": [
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
      "H",
      "I",
      null
    ]
  },
  {
    "name": "previousList",
    "line": 191,
    "value": [
      null,
      "backA",
      "backB",
      "backC",
      "backD",
      "backE",
      "backF",
      "backG",
      "backH"
    ]
  },
  {
    "name": "cursorList",
    "line": 208,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L185、L39、L11

### Mock 設定

```ts
// L209
query.mockImplementation(
            async (_filter: unknown, cursor: string | null) => {
                const index = pageMap.get(cursor);
                if (index === undefined) throw new Error("Unexpected cursor");
                cursorList.push(cursor);
                const archiveList = Array.from(
                    { length: index === 8 ? 7 : 30 },
                    (_, offset) => {
                        const id = String(index * 30 + offset + 1);
                        return createItem(id, id);
                    },
                );
                return {
                    archiveList,
                    pagination: {
                        total: 247,
                        pageSize: 30,
                        nextCursor: nextList[index],
                        previousCursor: previousList[index],
                        hasNextPage: index < 8,
                        hasPreviousPage: index > 0,
                    },
                };
            },
        )
// L42
vi.fn()
// L43
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L255
expect(cursorList).toEqual(
                    [null, "B", "C"].slice(0, depth.forward + 1),
                )
// L260
expect(preview.name()).toBe(String(id))
// L264
expect(cursorList).toContain("backB")
// L266
expect(cursorList).toContain("backA")
// L268
expect(cursorList).not.toContain("backB")
// L270
expect(preview.name()).toBe("181")
// L273
expect(preview.name()).toBe(String(id))
// L275
expect(
                    cursorList.filter((cursor) => cursor === "backB"),
                ).toHaveLength(1)
// L279
expect(preview.name()).toBe("247")
// L281
expect(preview.name()).toBe("1")
// L236
expect(preview.coverUrl()).toBe("/api/v1/raw/cover")
// L240
expect(preview.name()).toBe("1")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L251　無法靜態確認 originalConfig 的值

```ts
archivePreviewConfig.prefetch
```

- L254　無法靜態確認 { preview, cursorList } 的值

```ts
await openLongPreview()
```

- L258　可變測資

```ts
id = 2
```

- L271　可變測資

```ts
id = 180
```

- L186　無法靜態確認 { preview, query } 的值

```ts
createPreviewModel(
            createItem("collection", null),
        )
```

- L189　無法靜態確認 pageMap 的值

```ts
new Map<string | null, number>([[null, 0]])
```

- L211　無法靜態確認 index 的值

```ts
pageMap.get(cursor)
```

- L214　無法靜態確認 archiveList 的值

```ts
Array.from(
                    { length: index === 8 ? 7 : 30 },
                    (_, offset) => {
                        const id = String(index * 30 + offset + 1);
                        return createItem(id, id);
                    },
                )
```

- L217　無法靜態確認 id 的值

```ts
String(index * 30 + offset + 1)
```

- L40　無法靜態確認 item 的值

```ts
signal(initialItem)
```

- L41　無法靜態確認 scope 的值

```ts
signal<ArchiveScope | undefined>(undefined)
```

- L42　無法靜態確認 query 的值

```ts
vi.fn()
```

- L43　無法靜態確認 getCover 的值

```ts
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

- L52　無法靜態確認 preview 的值

```ts
TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope),
    )
```

<!-- sourceHash 9163c1ba41af140389ca1cf0afed8841714bcea3b04d9a4bf20ed84c4063b742 -->

<a id="case-a3a2dc281accac6866e7fcf227fa4ffa8da0887890df9caf2669bce7fb097d6a"></a>

## preview cursor window › serializes wheel changes across a pending eviction and wrap

待分析 · frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts#L288 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "observedIdList",
    "line": 290,
    "value": []
  },
  {
    "name": "directionList",
    "line": 291,
    "value": [
      -1,
      1,
      -1,
      -1,
      1
    ]
  },
  {
    "name": "nextList",
    "line": 190,
    "value": [
      "B",
      "C",
      "D",
      "E",
      "F",
      "G",
      "H",
      "I",
      null
    ]
  },
  {
    "name": "previousList",
    "line": 191,
    "value": [
      null,
      "backA",
      "backB",
      "backC",
      "backD",
      "backE",
      "backF",
      "backG",
      "backH"
    ]
  },
  {
    "name": "cursorList",
    "line": 208,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L185、L39、L11

### Mock 設定

```ts
// L209
query.mockImplementation(
            async (_filter: unknown, cursor: string | null) => {
                const index = pageMap.get(cursor);
                if (index === undefined) throw new Error("Unexpected cursor");
                cursorList.push(cursor);
                const archiveList = Array.from(
                    { length: index === 8 ? 7 : 30 },
                    (_, offset) => {
                        const id = String(index * 30 + offset + 1);
                        return createItem(id, id);
                    },
                );
                return {
                    archiveList,
                    pagination: {
                        total: 247,
                        pageSize: 30,
                        nextCursor: nextList[index],
                        previousCursor: previousList[index],
                        hasNextPage: index < 8,
                        hasPreviousPage: index > 0,
                    },
                };
            },
        )
// L42
vi.fn()
// L43
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L298
expect(observedIdList).toEqual(["247", "1", "247", "246", "247"])
// L236
expect(preview.coverUrl()).toBe("/api/v1/raw/cover")
// L240
expect(preview.name()).toBe("1")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L289　無法靜態確認 { preview } 的值

```ts
await openLongPreview()
```

- L186　無法靜態確認 { preview, query } 的值

```ts
createPreviewModel(
            createItem("collection", null),
        )
```

- L189　無法靜態確認 pageMap 的值

```ts
new Map<string | null, number>([[null, 0]])
```

- L211　無法靜態確認 index 的值

```ts
pageMap.get(cursor)
```

- L214　無法靜態確認 archiveList 的值

```ts
Array.from(
                    { length: index === 8 ? 7 : 30 },
                    (_, offset) => {
                        const id = String(index * 30 + offset + 1);
                        return createItem(id, id);
                    },
                )
```

- L217　無法靜態確認 id 的值

```ts
String(index * 30 + offset + 1)
```

- L40　無法靜態確認 item 的值

```ts
signal(initialItem)
```

- L41　無法靜態確認 scope 的值

```ts
signal<ArchiveScope | undefined>(undefined)
```

- L42　無法靜態確認 query 的值

```ts
vi.fn()
```

- L43　無法靜態確認 getCover 的值

```ts
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

- L52　無法靜態確認 preview 的值

```ts
TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope),
    )
```

<!-- sourceHash d6c01981e3398b92e7c4fa882db0cd9a0bd53c1927a28fac333b2ac95dbaee4a -->

<a id="case-1bf08542092dd7a01b4c3614352447c34fd4ff7c224eb0f193d6c920b11200e0"></a>

## preview boundaries and replacement › cycles through an ordered cover group and skips failed images

待分析 · frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts#L303 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L39、L11

### Mock 設定

```ts
// L307
getCover.mockResolvedValue({
            coverList: [{ fileId: "a" }, { fileId: "b" }],
        })
// L42
vi.fn()
// L43
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L312
expect(preview.coverUrl()).toBe("/api/v1/raw/a")
// L314
expect(getCover).toHaveBeenCalledExactlyOnceWith("work", false)
// L316
expect(preview.coverUrl()).toBe("/api/v1/raw/b")
// L318
expect(preview.coverUrl()).toBe("/api/v1/raw/a")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L304　無法靜態確認 { preview, getCover } 的值

```ts
createPreviewModel(
            createItem("work", null),
        )
```

- L40　無法靜態確認 item 的值

```ts
signal(initialItem)
```

- L41　無法靜態確認 scope 的值

```ts
signal<ArchiveScope | undefined>(undefined)
```

- L42　無法靜態確認 query 的值

```ts
vi.fn()
```

- L43　無法靜態確認 getCover 的值

```ts
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

- L52　無法靜態確認 preview 的值

```ts
TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope),
    )
```

<!-- sourceHash 75e2e9794b6e8b3e4cb61e59b15dc7e0f284fd8b4abf292c796148003c3fec52 -->

<a id="case-5843bd5c9f2446a8c84cbfdade408d29b5fe0e6fb4bbbe5641b1766d3371902e"></a>

## preview boundaries and replacement › locates a file by archive ID beyond the structural window and navigates both ways

待分析 · frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts#L321 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L39、L11、L28

### Mock 設定

```ts
// L326
query.mockImplementation(async (_filter, cursor) => {
            const index = Number(cursor ?? 1);
            const page = createPage(
                String(index),
                index < 8 ? String(index + 1) : null,
            );
            return {
                ...page,
                pagination: {
                    ...page.pagination,
                    hasPreviousPage: index > 1,
                    previousCursor: index > 1 ? String(index - 1) : null,
                },
            };
        })
// L42
vi.fn()
// L43
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L344
expect(preview.canNavigate()).toBe(true)
// L346
expect(preview.name()).toBe("7")
// L348
expect(preview.name()).toBe("8")
// L351
expect(preview.name()).toBe("6")
// L353
expect(filter.scope).toEqual(scope())
// L354
expect(filter.sort).toBeUndefined()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L322　無法靜態確認 { scope, preview, query } 的值

```ts
createPreviewModel(
            createItem("7", "image"),
        )
```

- L327　無法靜態確認 index 的值

```ts
Number(cursor ?? 1)
```

- L328　無法靜態確認 page 的值

```ts
createPage(
                String(index),
                index < 8 ? String(index + 1) : null,
            )
```

- L40　無法靜態確認 item 的值

```ts
signal(initialItem)
```

- L41　無法靜態確認 scope 的值

```ts
signal<ArchiveScope | undefined>(undefined)
```

- L42　無法靜態確認 query 的值

```ts
vi.fn()
```

- L43　無法靜態確認 getCover 的值

```ts
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

- L52　無法靜態確認 preview 的值

```ts
TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope),
    )
```

<!-- sourceHash 5fdd5bab207ca66bb6de4c7a1ff3642190fd725c8eccd8e1853a01d4982455c7 -->

<a id="case-01171d1cb88082582d88c8da966823511d098e1ab2896a4417c95043ed16b759"></a>

## preview boundaries and replacement › skips an unpreviewable first page and stops on a repeated empty cursor

待分析 · frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts#L358 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L39、L11、L28

### Mock 設定

```ts
// L362
getCover.mockResolvedValueOnce({ coverList: [] })
// L367
query
            .mockResolvedValueOnce({
                ...empty,
                pagination: { ...empty.pagination, nextCursor: "file" },
            })
            .mockResolvedValueOnce(createPage("visible", "loop"))
            .mockResolvedValue(empty)
// L367
query
            .mockResolvedValueOnce({
                ...empty,
                pagination: { ...empty.pagination, nextCursor: "file" },
            })
            .mockResolvedValueOnce(createPage("visible", "loop"))
// L367
query
            .mockResolvedValueOnce({
                ...empty,
                pagination: { ...empty.pagination, nextCursor: "file" },
            })
// L42
vi.fn()
// L43
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L378
expect(preview.canNavigate()).toBe(true)
// L379
expect(preview.coverUrl()).toBeNull()
// L380
expect(preview.name()).toBeNull()
// L383
expect(preview.name()).toBe("visible")
// L385
expect(preview.url()).toBe("/api/v1/raw/visible")
// L386
expect(query.mock.calls.map(([, cursor]) => cursor)).toEqual([
            null,
            "file",
            "loop",
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L359　無法靜態確認 { preview, query, getCover } 的值

```ts
createPreviewModel(
            createItem("book", null),
        )
```

- L363　無法靜態確認 empty 的值

```ts
{
            ...createPage("empty", "loop"),
            archiveList: [createItem("empty", null)],
        }
```

- L40　無法靜態確認 item 的值

```ts
signal(initialItem)
```

- L41　無法靜態確認 scope 的值

```ts
signal<ArchiveScope | undefined>(undefined)
```

- L42　無法靜態確認 query 的值

```ts
vi.fn()
```

- L43　無法靜態確認 getCover 的值

```ts
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

- L52　無法靜態確認 preview 的值

```ts
TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope),
    )
```

<!-- sourceHash 7d8043ece0b02be800594ac0a768734dbeb6f11854fefee8cf00139b7b09db16 -->

<a id="case-929a367c3e986ce2e00ff86f0bc648c770e8e7a9d250ab22b59cce328eb9ec84"></a>

## preview boundaries and replacement › discards queued wheel moves when the same view switches parents during an outstanding page

待分析 · frontend/src/entities/archive/ui/archive-item/archive-preview.model.spec.ts#L393 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L39、L11、L28

### Mock 設定

```ts
// L398
query
            .mockResolvedValueOnce(createPage("first", "next"))
            .mockReturnValueOnce(
                new Promise((resolve) => {
                    finish = resolve;
                }),
            )
// L398
query
            .mockResolvedValueOnce(createPage("first", "next"))
// L413
query.mockResolvedValue(newPage)
// L42
vi.fn()
// L43
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L408
expect(query).toHaveBeenCalledTimes(2)
// L416
expect(preview.name()).toBe("new-first")
// L420
expect(preview.coverUrl()).toBe("/api/v1/raw/new-cover")
// L421
expect(preview.name()).toBe("new-first")
// L423
expect(preview.name()).toBe("new-second")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L394　無法靜態確認 { item, preview, query } 的值

```ts
createPreviewModel(
            createItem("old", null),
        )
```

- L410　無法靜態確認 pending 的值

```ts
[preview.movePreview(1), preview.movePreview(1)]
```

- L411　無法靜態確認 newPage 的值

```ts
createPage("new-first")
```

- L40　無法靜態確認 item 的值

```ts
signal(initialItem)
```

- L41　無法靜態確認 scope 的值

```ts
signal<ArchiveScope | undefined>(undefined)
```

- L42　無法靜態確認 query 的值

```ts
vi.fn()
```

- L43　無法靜態確認 getCover 的值

```ts
vi.fn(async (id: string) => ({
        coverList: [{ fileId: id === "new" ? "new-cover" : "cover" }],
    }))
```

- L52　無法靜態確認 preview 的值

```ts
TestBed.runInInjectionContext(() =>
        injectArchivePreviewModel(item, scope),
    )
```
