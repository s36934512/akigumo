# backend/test/e2e/concept-set.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 14

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { sseStream } from "#app/infrastructure/sse/sse.js"; // backend/src/infrastructure/sse/sse.ts
import { seedArchive, seedPlacement } from "../support/archive.js"; // backend/test/support/archive.ts
import { useBackend } from "../support/http.js"; // backend/test/support/http.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash c1a0d7b611da760c3088471057df93a049963e07ccba1b2c7921cbfa1fb9a25a -->

<a id="case-1b1f447489eda6e6a0f41742ab6b42c6d05b211e980fb6ac5aa64747965f57f2"></a>

## rejects empty, conflicting, duplicate archive and missing targets before dispatch

待分析 · backend/test/e2e/concept-set.spec.ts#L12 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "path",
    "line": 10,
    "value": "/archive/concept/batch"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L9、L10

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L21
expect((await send(path, { changeList }, "PATCH")).status).toBe(400)
// L23
expect((await send(path, { changeList: [item] }, "PATCH")).status).toBe(404)
// L24
expect(await prisma.workflowState.count()).toBe(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L13　無法靜態確認 id 的值

```ts
randomUUID()
```

- L14　無法靜態確認 item 的值

```ts
{ archiveId: randomUUID(), addConceptIdList: [id], removeConceptIdList: [] }
```

- L9　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash c58cad062d33f5bdb155439a5df7e2fc0fbf663eb57778c1e20e0853f854e486 -->

<a id="case-7378ecd6dcd95199fc69e4586e1055c767a07467e6ba47d8f779c541e5c8dc1c"></a>

## commits mixed edits idempotently and rolls back missing graph endpoints

待分析 · backend/test/e2e/concept-set.spec.ts#L27 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "expectedEventList",
    "line": 65,
    "value": []
  },
  {
    "name": "path",
    "line": 10,
    "value": "/archive/concept/batch"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L9、L10

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L48
expect(await (await get(path + "/" + id)).json()).toEqual({ status })
// L56
expect(records.map((row) => [row.get(0), row.get(1)]).sort()).toEqual(
            [
                [first, b],
                [first, c],
                [second, a],
            ].sort(),
        )
// L92
expect(eventList.map((entry) => JSON.parse(entry.message))).toMatchObject(expectedEventList)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L28　無法靜態確認 first 的值

```ts
await seedArchive("First")
```

- L29　無法靜態確認 second 的值

```ts
await seedArchive("Second")
```

- L32　無法靜態確認 [a, b, c, missing] 的值

```ts
Array.from({ length: 4 }, () => randomUUID())
```

- L43　無法靜態確認 changeList 的值

```ts
[
        { archiveId: first, addConceptIdList: [b, b], removeConceptIdList: [a, a] },
        { archiveId: second, addConceptIdList: [a], removeConceptIdList: [b] },
    ]
```

- L49　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
            `
            MATCH (a:Archive)-[:HAS_CONCEPT]->(c:Concept)
            WHERE a.id IN $archiveIdList RETURN a.id, c.id
        `,
            { archiveIdList: [first, second] },
        )
```

- L64　無法靜態確認 cursor 的值

```ts
await sseStream.getLatestId()
```

- L66　可變測資

```ts
index = 0
```

- L67　無法靜態確認 state 的值

```ts
await submit(path, { changeList }, "PATCH")
```

- L80　無法靜態確認 failed 的值

```ts
await submit(
        path,
        {
            changeList: [
                { archiveId: first, addConceptIdList: [a], removeConceptIdList: [b] },
                { archiveId: second, addConceptIdList: [missing], removeConceptIdList: [] },
            ],
        },
        "PATCH",
    )
```

- L91　無法靜態確認 eventList 的值

```ts
await sseStream.readAfter(cursor ?? undefined)
```

- L9　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```
