# backend/test/unit/global-search.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　9 / 1 / 8 / 0 / 17

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { beforeEach, expect, test, vi } from "vitest";
import { handleSearchRoute } from "#app/modules/search/api/handler.js"; // backend/src/modules/search/api/handler.ts
```

### 共用前置與清理

```ts
// L44
beforeEach(() => {
    vi.resetAllMocks();
    archiveSearch.mockResolvedValue({ hits: [] });
    conceptSearch.mockResolvedValue({ hits: [] });
    graph.mockResolvedValue([]);
    findConcept.mockResolvedValue([]);
    findArchive.mockResolvedValue([]);
})
```

<!-- sourceHash 2bb3f8fc06e452a7a156a47237fa17fc0d88c5bfc8198887c89e1f0134b2238b -->

<a id="case-c520231a06ed2ebab37ea9ae833aa0dd04ea3dd1ba7a394fa1e11819145f6276"></a>

## rejects invalid search %j

已完成 · backend/test/unit/global-search.spec.ts#L52 列 1 · each

靜態擷取（static）　適用 hooks L44

語意來源　codex · requestSearch、beforeEach、test.each 參數表、status 與兩個 not.toHaveBeenCalled 斷言

**測試目的**　確認不合法的搜尋請求在查詢索引之前就被拒絕。

**前置條件**　透過 handleSearchRoute.request 直接呼叫路由。vi.mock 替換 Meilisearch、圖形查詢與 Prisma，每案先重設 Mock 並設定空結果。

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 52,
    "value": [
      {
        "keyword": "  "
      },
      {
        "limit": 0
      },
      {
        "limit": 51
      },
      {
        "targetList": []
      },
      {
        "targetList": [
          "other"
        ]
      }
    ]
  }
]
```

**測資說明**　requestSearch 預設使用前後帶空白的 cloud，表格逐列覆寫為純空白關鍵字、limit 0 或 51、空 targetList 或包含 other 的清單。

共用 fixture 與 helper　L37、L5

### Mock 設定

```ts
// L13
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => {
        switch (name) {
            case "archives":
                return { search: archiveSearch };

            case "concepts":
                return { search: conceptSearch };

            default:
                throw new Error(`Unexpected index: ${name}`);
        }
    },
}))
// L27
vi.mock("#app/modules/search/core/graph-repository.js", () => ({
    findSearchArchiveList: graph,
}))
// L30
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        archive: { findMany: findArchive },
        concept: { findMany: findConcept },
    },
}))
// L45
vi.resetAllMocks()
// L46
archiveSearch.mockResolvedValue({ hits: [] })
// L47
conceptSearch.mockResolvedValue({ hits: [] })
// L48
graph.mockResolvedValue([])
// L49
findConcept.mockResolvedValue([])
// L50
findArchive.mockResolvedValue([])
// L6
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
// L7
vi.fn()
// L8
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　將每列合併至預設內容，序列化為 JSON 並 POST 至 /search，再讀取回應與兩個搜尋 Mock 的呼叫紀錄。

**設計上的預期行為**　每列都應回傳 HTTP 400，且不應查詢 archive 或 concept 索引。

### Assertions 實際驗證的條件

```ts
// L59
expect((await requestSearch(body)).status).toBe(400)
// L60
expect(archiveSearch).not.toHaveBeenCalled()
// L61
expect(conceptSearch).not.toHaveBeenCalled()
```

**業務規則**　這五種無效輸入均應在索引搜尋前遭拒。

**Mock 限制與未驗證事項**　沒有檢查錯誤訊息、圖形或資料庫呼叫，也未連線至真實搜尋服務。

### 尚未解析的資訊

- L6　無法靜態確認 { archiveSearch, conceptSearch, graph, findArchive, findConcept } 的值

```ts
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
```

<!-- sourceHash d2b148b996e5a0f38853457804556dc006996f7c0f6c43cc25e88df842cbed68 -->

<a id="case-7e0ad8991f56d90c1a2960efbafb1d1dbfd192bafa8fe8db882c5a5e85b89645"></a>

## empty results have no synthetic total

待分析 · backend/test/unit/global-search.spec.ts#L63 列 1

靜態擷取（static）　適用 hooks L44

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "empty",
    "line": 64,
    "value": {
      "returnedCount": 0,
      "truncated": false,
      "resultList": []
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L37、L5

### Mock 設定

```ts
// L13
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => {
        switch (name) {
            case "archives":
                return { search: archiveSearch };

            case "concepts":
                return { search: conceptSearch };

            default:
                throw new Error(`Unexpected index: ${name}`);
        }
    },
}))
// L27
vi.mock("#app/modules/search/core/graph-repository.js", () => ({
    findSearchArchiveList: graph,
}))
// L30
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        archive: { findMany: findArchive },
        concept: { findMany: findConcept },
    },
}))
// L45
vi.resetAllMocks()
// L46
archiveSearch.mockResolvedValue({ hits: [] })
// L47
conceptSearch.mockResolvedValue({ hits: [] })
// L48
graph.mockResolvedValue([])
// L49
findConcept.mockResolvedValue([])
// L50
findArchive.mockResolvedValue([])
// L6
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
// L7
vi.fn()
// L8
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L65
expect(await (await requestSearch()).json()).toEqual({
        archive: empty,
        concept: empty,
    })
// L69
expect(archiveSearch).toHaveBeenCalledWith("cloud", {
        offset: 0,
        limit: 101,
        showMatchesPosition: true,
    })
// L74
expect(conceptSearch).toHaveBeenCalledWith("cloud", {
        offset: 0,
        limit: 101,
        attributesToSearchOn: ["name"],
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L6　無法靜態確認 { archiveSearch, conceptSearch, graph, findArchive, findConcept } 的值

```ts
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
```

<!-- sourceHash da12df8c6a30fd05a20965b274aa7dae942c556a4e53f9f06c08e114fb993c17 -->

<a id="case-7a77028beb2259a867a4d067e56f605c97befd77554f5ebc5e43b6ad82e13d04"></a>

## preserves index order, all sources, and breaks graph ties by match count then ID

待分析 · backend/test/unit/global-search.spec.ts#L80 列 1

靜態擷取（static）　適用 hooks L44

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "idList",
    "line": 94,
    "value": [
      "d",
      "b",
      "a",
      "z",
      "c",
      "missing"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L5、L37

### Mock 設定

```ts
// L81
archiveSearch.mockResolvedValue({
        hits: [
            { id: "z" },
            { id: "d", _matchesPosition: { name: [{}], description: [{}] } },
        ],
    })
// L87
conceptSearch.mockResolvedValue({
        hits: [{ id: "y" }, { id: "x" }, { id: "deleted" }],
    })
// L90
findConcept.mockResolvedValue([
        { id: "x", name: "second" },
        { id: "y", name: "first" },
    ])
// L95
graph.mockResolvedValue(
        idList.map((id) => ({
            id,
            currentFileId: null,
            conceptIdList: ["d", "c"].includes(id) ? ["y", "x"] : ["y"],
        })),
    )
// L102
findArchive.mockResolvedValue(idList.slice(0, -1).map((id) => ({ id })))
// L13
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => {
        switch (name) {
            case "archives":
                return { search: archiveSearch };

            case "concepts":
                return { search: conceptSearch };

            default:
                throw new Error(`Unexpected index: ${name}`);
        }
    },
}))
// L27
vi.mock("#app/modules/search/core/graph-repository.js", () => ({
    findSearchArchiveList: graph,
}))
// L30
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        archive: { findMany: findArchive },
        concept: { findMany: findConcept },
    },
}))
// L45
vi.resetAllMocks()
// L46
archiveSearch.mockResolvedValue({ hits: [] })
// L47
conceptSearch.mockResolvedValue({ hits: [] })
// L48
graph.mockResolvedValue([])
// L49
findConcept.mockResolvedValue([])
// L50
findArchive.mockResolvedValue([])
// L6
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
// L7
vi.fn()
// L8
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L104
expect(await response.json()).toMatchObject({
        archive: {
            returnedCount: 4,
            truncated: true,
            resultList: [
                {
                    archive: { id: "z" },
                    matchList: [
                        { source: "UNSPECIFIED" },
                        { source: "CONCEPT", conceptId: "y" },
                    ],
                },
                {
                    archive: { id: "d" },
                    matchList: [
                        { source: "NAME" },
                        { source: "DESCRIPTION" },
                        { source: "CONCEPT", conceptId: "y" },
                        { source: "CONCEPT", conceptId: "x" },
                    ],
                },
                { archive: { id: "c" } },
                { archive: { id: "a" } },
            ],
        },
        concept: {
            returnedCount: 2,
            truncated: false,
            resultList: [{ id: "y" }, { id: "x" }],
        },
    })
// L135
expect(graph).toHaveBeenCalledExactlyOnceWith(["z", "d"], ["y", "x"])
// L136
expect(findArchive).toHaveBeenCalledOnce()
// L137
expect(findConcept).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L103　無法靜態確認 response 的值

```ts
await requestSearch({ limit: 4 })
```

- L6　無法靜態確認 { archiveSearch, conceptSearch, graph, findArchive, findConcept } 的值

```ts
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
```

<!-- sourceHash 4e14fef204d372d51dbbc8db09a91d6e55db1e8e58cb3a6080f710b18b16cd5b -->

<a id="case-b3a24f2dc75598a65305b3fdfd661f6899550c3331aa287233bbba117ece3075"></a>

## reports index overflow even if every candidate is stale

待分析 · backend/test/unit/global-search.spec.ts#L139 列 1

靜態擷取（static）　適用 hooks L44

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L5、L37

### Mock 設定

```ts
// L140
archiveSearch.mockResolvedValue({
        hits: Array.from({ length: 101 }, (_, id) => ({ id: String(id) })),
    })
// L13
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => {
        switch (name) {
            case "archives":
                return { search: archiveSearch };

            case "concepts":
                return { search: conceptSearch };

            default:
                throw new Error(`Unexpected index: ${name}`);
        }
    },
}))
// L27
vi.mock("#app/modules/search/core/graph-repository.js", () => ({
    findSearchArchiveList: graph,
}))
// L30
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        archive: { findMany: findArchive },
        concept: { findMany: findConcept },
    },
}))
// L45
vi.resetAllMocks()
// L46
archiveSearch.mockResolvedValue({ hits: [] })
// L47
conceptSearch.mockResolvedValue({ hits: [] })
// L48
graph.mockResolvedValue([])
// L49
findConcept.mockResolvedValue([])
// L50
findArchive.mockResolvedValue([])
// L6
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
// L7
vi.fn()
// L8
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L147
expect(await response.json()).toMatchObject({
        archive: { returnedCount: 0, truncated: true },
    })
// L150
expect(graph.mock.calls[0][0]).toHaveLength(100)
// L151
expect(conceptSearch).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L143　無法靜態確認 response 的值

```ts
await requestSearch({
        targetList: ["ARCHIVE"],
        includeConceptArchives: false,
    })
```

- L6　無法靜態確認 { archiveSearch, conceptSearch, graph, findArchive, findConcept } 的值

```ts
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
```

<!-- sourceHash f8960eca1fba223d171df126a89254f0ce267f6f18cf38eec7fa41614440b816 -->

<a id="case-3a5479fdc80c811020b65732f25681ede2985a4f70cac8063f6c2b42941a171f"></a>

## concept only restores index order without archive or graph queries

待分析 · backend/test/unit/global-search.spec.ts#L153 列 1

靜態擷取（static）　適用 hooks L44

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L5、L37

### Mock 設定

```ts
// L154
conceptSearch.mockResolvedValue({
        hits: [{ id: "z" }, { id: "deleted" }, { id: "a" }],
    })
// L157
findConcept.mockResolvedValue([{ id: "a" }, { id: "z" }])
// L13
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => {
        switch (name) {
            case "archives":
                return { search: archiveSearch };

            case "concepts":
                return { search: conceptSearch };

            default:
                throw new Error(`Unexpected index: ${name}`);
        }
    },
}))
// L27
vi.mock("#app/modules/search/core/graph-repository.js", () => ({
    findSearchArchiveList: graph,
}))
// L30
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        archive: { findMany: findArchive },
        concept: { findMany: findConcept },
    },
}))
// L45
vi.resetAllMocks()
// L46
archiveSearch.mockResolvedValue({ hits: [] })
// L47
conceptSearch.mockResolvedValue({ hits: [] })
// L48
graph.mockResolvedValue([])
// L49
findConcept.mockResolvedValue([])
// L50
findArchive.mockResolvedValue([])
// L6
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
// L7
vi.fn()
// L8
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L159
expect(await response.json()).toEqual({
        archive: { resultList: [], returnedCount: 0, truncated: false },
        concept: {
            resultList: [{ id: "z" }],
            returnedCount: 1,
            truncated: true,
        },
    })
// L167
expect(archiveSearch).not.toHaveBeenCalled()
// L168
expect(graph).not.toHaveBeenCalled()
// L169
expect(findArchive).not.toHaveBeenCalled()
// L170
expect(conceptSearch).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L158　無法靜態確認 response 的值

```ts
await requestSearch({ targetList: ["CONCEPT"], limit: 1 })
```

- L6　無法靜態確認 { archiveSearch, conceptSearch, graph, findArchive, findConcept } 的值

```ts
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
```

<!-- sourceHash a516d565bf5be5216f33f72daa825af5f829dca33eb41d4c471c7528091b1b0c -->

<a id="case-9ec7b1973b737949844c3a0ff5eebfe4fe6bfa286bb658b59d3b6ef28fc528dc"></a>

## ranks related archives by the best valid concept even if reasons arrive out of order

待分析 · backend/test/unit/global-search.spec.ts#L172 列 1

靜態擷取（static）　適用 hooks L44

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L5、L37

### Mock 設定

```ts
// L173
conceptSearch.mockResolvedValue({
        hits: [{ id: "top" }, { id: "middle" }, { id: "last" }],
    })
// L176
findConcept.mockResolvedValue([
        { id: "last" },
        { id: "middle" },
        { id: "top" },
    ])
// L181
graph.mockResolvedValue([
        { id: "a", currentFileId: null, conceptIdList: ["middle"] },
        { id: "b", currentFileId: null, conceptIdList: ["last", "top"] },
        { id: "c", currentFileId: null, conceptIdList: ["missing"] },
    ])
// L186
findArchive.mockResolvedValue([{ id: "a" }, { id: "b" }, { id: "c" }])
// L13
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => {
        switch (name) {
            case "archives":
                return { search: archiveSearch };

            case "concepts":
                return { search: conceptSearch };

            default:
                throw new Error(`Unexpected index: ${name}`);
        }
    },
}))
// L27
vi.mock("#app/modules/search/core/graph-repository.js", () => ({
    findSearchArchiveList: graph,
}))
// L30
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        archive: { findMany: findArchive },
        concept: { findMany: findConcept },
    },
}))
// L45
vi.resetAllMocks()
// L46
archiveSearch.mockResolvedValue({ hits: [] })
// L47
conceptSearch.mockResolvedValue({ hits: [] })
// L48
graph.mockResolvedValue([])
// L49
findConcept.mockResolvedValue([])
// L50
findArchive.mockResolvedValue([])
// L6
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
// L7
vi.fn()
// L8
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L188
expect(await response.json()).toMatchObject({
        archive: {
            returnedCount: 2,
            truncated: false,
            resultList: [{ archive: { id: "b" } }, { archive: { id: "a" } }],
        },
        concept: { resultList: [], returnedCount: 0, truncated: false },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L187　無法靜態確認 response 的值

```ts
await requestSearch({ targetList: ["ARCHIVE"] })
```

- L6　無法靜態確認 { archiveSearch, conceptSearch, graph, findArchive, findConcept } 的值

```ts
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
```

<!-- sourceHash 68706f2df054314272bb3a0ea173d01369b1de4757e847fb2f1245950f68face -->

<a id="case-5b33e16f26c8dd59c889d7e084f8fc84b21c6a70cdf72da0c4342cb841fbba78"></a>

## concept overflow propagates only to groups using that index

待分析 · backend/test/unit/global-search.spec.ts#L197 列 1

靜態擷取（static）　適用 hooks L44

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L5、L37

### Mock 設定

```ts
// L201
conceptSearch.mockResolvedValue({ hits: hitList })
// L202
findConcept.mockResolvedValue([{ id: "9" }])
// L13
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => {
        switch (name) {
            case "archives":
                return { search: archiveSearch };

            case "concepts":
                return { search: conceptSearch };

            default:
                throw new Error(`Unexpected index: ${name}`);
        }
    },
}))
// L27
vi.mock("#app/modules/search/core/graph-repository.js", () => ({
    findSearchArchiveList: graph,
}))
// L30
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        archive: { findMany: findArchive },
        concept: { findMany: findConcept },
    },
}))
// L45
vi.resetAllMocks()
// L46
archiveSearch.mockResolvedValue({ hits: [] })
// L47
conceptSearch.mockResolvedValue({ hits: [] })
// L48
graph.mockResolvedValue([])
// L49
findConcept.mockResolvedValue([])
// L50
findArchive.mockResolvedValue([])
// L6
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
// L7
vi.fn()
// L8
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L204
expect(await expanded.json()).toMatchObject({
        archive: { returnedCount: 0, truncated: true },
        concept: { returnedCount: 0, truncated: false },
    })
// L208
expect(findConcept.mock.calls[0][0].where.id.in).toHaveLength(100)
// L209
expect(graph).toHaveBeenCalledWith([], ["9"])
// L212
expect(await separate.json()).toMatchObject({
        archive: { returnedCount: 0, truncated: false },
        concept: { returnedCount: 1, truncated: true },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L198　無法靜態確認 hitList 的值

```ts
Array.from({ length: 101 }, (_, id) => ({
        id: String(id),
    }))
```

- L203　無法靜態確認 expanded 的值

```ts
await requestSearch({ targetList: ["ARCHIVE"] })
```

- L211　無法靜態確認 separate 的值

```ts
await requestSearch({ includeConceptArchives: false })
```

- L6　無法靜態確認 { archiveSearch, conceptSearch, graph, findArchive, findConcept } 的值

```ts
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
```

<!-- sourceHash f7e99762a1052d76c8a225cf7cb3065e8eacb2b6ab1f5fb5cc2cfb537674af05 -->

<a id="case-bd6bfcbf19fac965bce09a066bce454ce29d4ef22b55c5330e22f36fe8aad71f"></a>

## graph truncation survives stale archive filtering

待分析 · backend/test/unit/global-search.spec.ts#L217 列 1

靜態擷取（static）　適用 hooks L44

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L5、L37

### Mock 設定

```ts
// L218
archiveSearch.mockResolvedValue({ hits: [{ id: "gone" }] })
// L219
graph.mockResolvedValue([
        { id: "gone", truncated: true, conceptIdList: [], currentFileId: null },
    ])
// L13
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => {
        switch (name) {
            case "archives":
                return { search: archiveSearch };

            case "concepts":
                return { search: conceptSearch };

            default:
                throw new Error(`Unexpected index: ${name}`);
        }
    },
}))
// L27
vi.mock("#app/modules/search/core/graph-repository.js", () => ({
    findSearchArchiveList: graph,
}))
// L30
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        archive: { findMany: findArchive },
        concept: { findMany: findConcept },
    },
}))
// L45
vi.resetAllMocks()
// L46
archiveSearch.mockResolvedValue({ hits: [] })
// L47
conceptSearch.mockResolvedValue({ hits: [] })
// L48
graph.mockResolvedValue([])
// L49
findConcept.mockResolvedValue([])
// L50
findArchive.mockResolvedValue([])
// L6
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
// L7
vi.fn()
// L8
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L222
expect(await (await requestSearch()).json()).toMatchObject({
        archive: { resultList: [], returnedCount: 0, truncated: true },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L6　無法靜態確認 { archiveSearch, conceptSearch, graph, findArchive, findConcept } 的值

```ts
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
```

<!-- sourceHash 4c9fc081fc3c2f6c3fb1f6d9509ffd82f74e39815c0d3b3646902100555ce8b3 -->

<a id="case-f0e421f19279c073fc7ab34cfa8a0b02efb4cf446e007aec7fdefedb0154162d"></a>

## returns 503 on %s failure

待分析 · backend/test/unit/global-search.spec.ts#L226 列 1 · each

靜態擷取（static）　適用 hooks L44

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 226,
    "value": [
      "Meilisearch",
      "Neo4j"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L5、L37

### Mock 設定

```ts
// L229
vi.spyOn(console, "error").mockImplementation(() => {})
// L229
vi.spyOn(console, "error")
// L230
archiveSearch.mockResolvedValue({ hits: [{ id: "a" }] })
// L231
(service === "Neo4j" ? graph : archiveSearch).mockRejectedValue(
            new Error("unavailable"),
        )
// L13
vi.mock("#app/infrastructure/meilisearch/index.js", () => ({
    getSearchIndex: (name: string) => {
        switch (name) {
            case "archives":
                return { search: archiveSearch };

            case "concepts":
                return { search: conceptSearch };

            default:
                throw new Error(`Unexpected index: ${name}`);
        }
    },
}))
// L27
vi.mock("#app/modules/search/core/graph-repository.js", () => ({
    findSearchArchiveList: graph,
}))
// L30
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        archive: { findMany: findArchive },
        concept: { findMany: findConcept },
    },
}))
// L45
vi.resetAllMocks()
// L46
archiveSearch.mockResolvedValue({ hits: [] })
// L47
conceptSearch.mockResolvedValue({ hits: [] })
// L48
graph.mockResolvedValue([])
// L49
findConcept.mockResolvedValue([])
// L50
findArchive.mockResolvedValue([])
// L6
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
// L7
vi.fn()
// L8
vi.fn()
// L9
vi.fn()
// L10
vi.fn()
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L235
expect(response.status).toBe(503)
// L236
expect(await response.json()).toEqual({
            message: "SEARCH_UNAVAILABLE",
        })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L234　無法靜態確認 response 的值

```ts
await requestSearch()
```

- L6　無法靜態確認 { archiveSearch, conceptSearch, graph, findArchive, findConcept } 的值

```ts
vi.hoisted(() => ({
        archiveSearch: vi.fn(),
        conceptSearch: vi.fn(),
        graph: vi.fn(),
        findArchive: vi.fn(),
        findConcept: vi.fn(),
    }))
```
