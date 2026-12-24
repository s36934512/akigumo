# backend/test/integration/global-search.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 10

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { beforeAll, expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { initializeSearchIndex } from "#app/infrastructure/meilisearch/index.js"; // backend/src/infrastructure/meilisearch/index.ts
import { handleSearchRoute } from "#app/modules/search/api/handler.js"; // backend/src/modules/search/api/handler.ts
import { findSearchArchiveList } from "#app/modules/search/core/graph-repository.js"; // backend/src/modules/search/core/graph-repository.ts
import { initializeArchiveSearchIndex } from "#app/modules/search/index/archive/settings.js"; // backend/src/modules/search/index/archive/settings.ts
import { initializeConceptSearchIndex } from "#app/modules/search/index/ontology/settings.js"; // backend/src/modules/search/index/ontology/settings.ts
import { syncSearchEntity } from "#app/modules/search/sync/search-sync-handler.js"; // backend/src/modules/search/sync/search-sync-handler.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

```ts
// L12
beforeAll(async () => {
    await initializeSearchIndex();
    await Promise.all([
        initializeArchiveSearchIndex(),
        initializeConceptSearchIndex(),
    ]);
})
```

<!-- sourceHash c520a9c0a8768a055bb779a16c63843cce0777cc5e4ffa258f84713bef22de1f -->

<a id="case-7d630dc6d89dbbfdf5cf201e3640eb9e0e5f77f76616e01d94ac80ab377fa1fa"></a>

## merges field and concept matches across live parents and ignores deleted placements

待分析 · backend/test/integration/global-search.spec.ts#L20 列 1

靜態擷取（static）　適用 hooks L12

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
// L82
expect(response.status).toBe(200)
// L85
expect(await search(true)).toMatchObject({
        archive: {
            returnedCount: 3,
            resultList: [
                {
                    archive: { id: direct },
                    matchList: [
                        { source: "NAME" },
                        { source: "DESCRIPTION" },
                        { source: "CONCEPT", conceptId: concept },
                    ],
                },
                {
                    archive: { id: description },
                    matchList: [{ source: "DESCRIPTION" }],
                },
                {
                    archive: { id: related },
                    matchList: [{ source: "CONCEPT", conceptId: concept }],
                },
            ],
        },
        concept: { returnedCount: 1, resultList: [{ id: concept }] },
    })
// L109
expect(await search(true, keyword.replace("Cirro", "Cireo"))).toMatchObject(
        {
            archive: { returnedCount: 3 },
            concept: { returnedCount: 1 },
        },
    )
// L115
expect(await search(false)).toMatchObject({
        archive: { returnedCount: 2 },
    })
// L122
expect(await search(true)).toMatchObject({ archive: { returnedCount: 2 } })
// L127
expect(await search(true)).toMatchObject({
        archive: { returnedCount: 1 },
        concept: { returnedCount: 0 },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L21　無法靜態確認 keyword 的值

```ts
"Cirrostratus" + randomUUID().replaceAll("-", "")
```

- L22　無法靜態確認 [direct, related, deleted, description, concept, other] 的值

```ts
Array.from(
        { length: 6 },
        () => randomUUID(),
    )
```

- L77　無法靜態確認 response 的值

```ts
await handleSearchRoute.request("/search", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ keyword: input, includeConceptArchives }),
        })
```

<!-- sourceHash b71fb6f513496b52ba346b41d867fc5de50c9c55fdfae03e5ef95b0f2c898bc0 -->

<a id="case-fc814c2b769861ca99703b4c43dc6009611fa02de5e8c306fb462ce4ad7f39eb"></a>

## bounds high fan-out and keeps all reasons on direct hits outside the window

待分析 · backend/test/integration/global-search.spec.ts#L133 列 1

靜態擷取（static）　適用 hooks L12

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
// L143
expect(rowList.map((row) => row.id).sort()).toEqual([
        ...idList.slice(0, 100),
        idList[104],
    ])
// L147
expect(
        rowList.every(
            (row) => row.truncated && row.conceptIdList[0] === conceptId,
        ),
    ).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L134　無法靜態確認 idList 的值

```ts
Array.from({ length: 105 }, () => randomUUID()).sort()
```

- L135　無法靜態確認 conceptId 的值

```ts
randomUUID()
```

- L142　無法靜態確認 rowList 的值

```ts
await findSearchArchiveList([idList[104]], [conceptId])
```

<!-- sourceHash 1a44569d94843070204829164de96fcaf774abd648968338a193ae046f5884a7 -->

<a id="case-66a5f2653269537d452ffdaa07d94176623d15451706a241c3f8b3a122ee0ba7"></a>

## graph match reasons preserve the input concept ranking

待分析 · backend/test/integration/global-search.spec.ts#L154 列 1

靜態擷取（static）　適用 hooks L12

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
// L170
expect(rowList).toMatchObject([{ id: archiveId, conceptIdList }])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L155　無法靜態確認 archiveId 的值

```ts
randomUUID()
```

- L156　無法靜態確認 first 的值

```ts
randomUUID()
```

- L157　無法靜態確認 second 的值

```ts
randomUUID()
```

- L169　無法靜態確認 rowList 的值

```ts
await findSearchArchiveList([], conceptIdList)
```
