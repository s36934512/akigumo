# backend/test/integration/search.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　5 / 0 / 5 / 0 / 17

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { beforeAll, expect, test } from "vitest";
import { initializeModules } from "#app/app/initialize-modules.js"; // backend/src/app/initialize-modules.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { logger } from "#app/infrastructure/logger/logger.js"; // backend/src/infrastructure/logger/logger.ts
import { initializeSearchIndex } from "#app/infrastructure/meilisearch/index.js"; // backend/src/infrastructure/meilisearch/index.ts
import * as repository from "#app/infrastructure/search-sync/repository/search-sync-outbox-repository.js"; // backend/src/infrastructure/search-sync/repository/search-sync-outbox-repository.ts
import { deleteConceptList } from "#app/modules/ontology/ontology-delete/core/service.js"; // backend/src/modules/ontology/ontology-delete/core/service.ts
import { createConceptBatch } from "#app/modules/ontology/ontology-registry/core/service.js"; // backend/src/modules/ontology/ontology-registry/core/service.ts
import { searchArchive } from "#app/modules/search/index/archive/service.js"; // backend/src/modules/search/index/archive/service.ts
import { searchConcept } from "#app/modules/search/index/ontology/service.js"; // backend/src/modules/search/index/ontology/service.ts
import { syncSearchEntity } from "#app/modules/search/sync/search-sync-handler.js"; // backend/src/modules/search/sync/search-sync-handler.ts
import { SearchSyncWorker } from "#app/modules/search/sync/search-sync-worker.js"; // backend/src/modules/search/sync/search-sync-worker.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

```ts
// L16
beforeAll(async () => {
    await initializeSearchIndex();
    await initializeModules();
})
```

<!-- sourceHash 1e22eaf6daf68c4c2fa1092b898d4ad4d80e1c386b11e6c5c359561219d496da -->

<a id="case-e82896d274c6b094d0b939d8f673f3f4d8234865a6e2d91cd538d888cc0d7765"></a>

## both indexes expose current documents, replays converge and soft deletion removes the concept

待分析 · backend/test/integration/search.spec.ts#L28 列 1

靜態擷取（static）　適用 hooks L16

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "options",
    "line": 40,
    "value": {
      "limit": 20,
      "offset": 0
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L20

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L38
expect(list).toHaveLength(2)
// L41
expect((await searchArchive(name, options)).hits).toMatchObject([{ id, name, type: "SERIES" }])
// L42
expect((await searchConcept(name, options)).hits).toMatchObject([{ id: conceptId, name }])
// L44
expect(await syncNextBatch()).toMatchObject([{ entityId: conceptId, operation: "DELETE" }])
// L46
expect((await searchConcept(name, options)).hits).toEqual([])
// L49
expect((await searchArchive(name, options)).hits).toEqual([])
// L24
expect(await repository.complete(row)).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L29　無法靜態確認 name 的值

```ts
"Cirrostratus" + randomUUID().replaceAll("-", "")
```

- L30　無法靜態確認 { id } 的值

```ts
await prisma.archive.create({ data: { name, type: "SERIES" } })
```

- L36　無法靜態確認 [conceptId] 的值

```ts
await createConceptBatch([{ name }])
```

- L37　無法靜態確認 list 的值

```ts
await syncNextBatch()
```

- L21　無法靜態確認 list 的值

```ts
await repository.claimBatch({ limit: 10 })
```

<!-- sourceHash 3dc752736ecc549f93edcfd9e092462e297a7eb26cb31a1d96142910c61c751f -->

<a id="case-214cab393fccbea0605e95bf71d93c801c39f848fdf30bab3c5c8676d5c07d37"></a>

## concurrent claims preserve per-entity FIFO and reject foreign completion

待分析 · backend/test/integration/search.spec.ts#L51 列 1

靜態擷取（static）　適用 hooks L16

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
// L62
expect(list).toMatchObject([
        { entityId, operation: "UPSERT", attempts: 1 },
    ])
// L67
expect(await repository.complete(foreign)).toBe(false)
// L68
expect(await repository.retry(foreign)).toBe("LOST")
// L69
expect(await claim()).toEqual([])
// L70
expect(await repository.complete(first)).toBe(true)
// L71
expect(await repository.complete(first)).toBe(false)
// L72
expect(await claim()).toMatchObject([{ entityId, operation: "DELETE" }])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L52　無法靜態確認 entityId 的值

```ts
randomUUID()
```

- L53　無法靜態確認 data 的值

```ts
{ entityId, entityType: "CONCEPT" as const }
```

- L61　無法靜態確認 list 的值

```ts
(await Promise.all([claim(), claim()])).flat()
```

- L65　無法靜態確認 [first] 的值

```ts
list
```

- L66　無法靜態確認 foreign 的值

```ts
{ id: first.id, processingId: randomUUID() }
```

<!-- sourceHash b1b6f661d35d63141634c423c03ea5f525228d3f21ef824bb98229587d9178a8 -->

<a id="case-dc9e3f83cffdf72091fba42a1ba259afb6804800f6ed4c87ad902d317273a980"></a>

## expired lease changes owner and the fifth failure is terminal

待分析 · backend/test/integration/search.spec.ts#L74 列 1

靜態擷取（static）　適用 hooks L16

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
// L89
expect(await repository.recoverStale()).toBe(1)
// L90
expect(await repository.complete(first)).toBe(false)
// L92
expect(next.attempts).toBe(5)
// L93
expect(next.processingId).not.toBe(first.processingId)
// L94
expect(await repository.retry(next)).toBe("FAILED")
// L95
expect(await claim()).toEqual([])
// L96
expect(
        await prisma.searchSyncOutbox.findUnique({ where: { id } }),
    ).toMatchObject({
        status: "FAILED",
        processingId: null,
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L75　無法靜態確認 { id } 的值

```ts
await prisma.searchSyncOutbox.create({
        data: {
            entityId: randomUUID(),
            entityType: "ARCHIVE",
            operation: "UPSERT",
            attempts: 3,
        },
    })
```

- L84　無法靜態確認 [first] 的值

```ts
await claim()
```

- L91　無法靜態確認 [next] 的值

```ts
await claim()
```

<!-- sourceHash 691b91f8bc140f76cbc5c687f3c1ca52e364eedb83db00f804c2ec425abfdcb9 -->

<a id="case-9f15f06d43507e568409cc18d0265704172601b802df5fbcd16b9f4999e244bd"></a>

## transport failure leaves a scheduled retry, never a completed task

待分析 · backend/test/integration/search.spec.ts#L103 列 1

靜態擷取（static）　適用 hooks L16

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
// L119
expect
            .poll(() => prisma.searchSyncOutbox.findUnique({ where: { id } }), {
                timeout: 5000,
                interval: 25,
            })
            .toMatchObject({
                status: "PENDING",
                attempts: 1,
                completedAt: null,
                processingId: null,
            })
// L137
expect(row.scheduledAt.getTime() - row.updatedAt.getTime()).toBe(1000)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L104　無法靜態確認 { id } 的值

```ts
await prisma.searchSyncOutbox.create({
        data: {
            entityId: randomUUID(),
            entityType: "CONCEPT",
            operation: "UPSERT",
        },
    })
```

- L111　無法靜態確認 worker 的值

```ts
new SearchSyncWorker({
        logger,
        async sync() {
            throw new Error("index offline");
        },
    })
```

- L117　無法靜態確認 run 的值

```ts
worker.run()
```

- L134　無法靜態確認 row 的值

```ts
await prisma.searchSyncOutbox.findUniqueOrThrow({
        where: { id },
    })
```

<!-- sourceHash 8d8239a1e9874754a2133f1438b1ea2c5bc7ffaddba035ece960adfc0bdb09fc -->

<a id="case-89b9e46909bec0c4387be94de6efa3df333e8b8f529f657f56a3773a9f17bab4"></a>

## rejects invalid batch limits

待分析 · backend/test/integration/search.spec.ts#L139 列 1

靜態擷取（static）　適用 hooks L16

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
// L140
expect(repository.claimBatch({ limit: 0 })).rejects.toThrow("positive safe integer")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告
