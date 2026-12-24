# backend/test/integration/list-archive.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 32

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { ManagedTransaction } from "neo4j-driver";
import { test, vi } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import {
    type ListArchiveQuery,
    ListArchiveQuerySchema,
} from "#app/modules/archive/archive-query/contracts/query/list-archive.js"; // backend/src/modules/archive/archive-query/contracts/query/list-archive.ts
import {
    createArchiveQueryHash,
    decodeArchiveCursor,
    encodeArchiveCursor,
} from "#app/modules/archive/archive-query/query/list-archive/cursor.js"; // backend/src/modules/archive/archive-query/query/list-archive/cursor.ts
import { listArchive } from "#app/modules/archive/archive-query/query/list-archive/service.js"; // backend/src/modules/archive/archive-query/query/list-archive/service.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 20647b7753d7801a08a0c0e743f108a5457cfdab8c50e34d27d6953ac6f634db -->

<a id="case-b87ca205797932068e0e19f1ca09a832ffe6049bb0e55b26fba0825dab764995"></a>

## bidirectional Archive pagination in a rolled-back Neo4j transaction

待分析 · backend/test/integration/list-archive.spec.ts#L19 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "queryList",
    "line": 62,
    "value": []
  },
  {
    "name": "positionAsc",
    "line": 173,
    "value": {
      "field": "position",
      "direction": "asc"
    }
  },
  {
    "name": "nameDesc",
    "line": 177,
    "value": {
      "field": "name",
      "direction": "desc"
    }
  },
  {
    "name": "stale",
    "line": 197,
    "value": {
      "status": 409,
      "message": "CURSOR_STALE"
    }
  },
  {
    "name": "mixed",
    "line": 198,
    "value": {
      "sort": [
        {
          "field": "position",
          "direction": "asc"
        },
        {
          "field": "name",
          "direction": "desc"
        }
      ]
    }
  },
  {
    "name": "updatedAsc",
    "line": 305,
    "value": {
      "field": "updatedAt",
      "direction": "asc"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L69
vi.spyOn(managed, "run").mockImplementation((query, param) => {
        const cypher =
            typeof query === "object" && "text" in query
                ? query.text
                : String(query);
        queryList.push(cypher);
        const result = tx.run(query, param);
        if (simulateWrite && cypher.includes("RETURN total, archiveList")) {
            pendingWrite = Promise.resolve(
                tx.run(
                    "MATCH (p:Archive {id:$parentId}) SET p._collectionRevision=p._collectionRevision+1",
                    { parentId },
                ),
            );
        }
        return result;
    })
// L69
vi.spyOn(managed, "run")
// L86
vi.spyOn(driver, "session").mockImplementation(() => {
        const scopedSession = driverSession();
        scopedSession.executeRead = async (read) => read(managed);
        return scopedSession;
    })
// L86
vi.spyOn(driver, "session")
// L252
vi.spyOn(Date, "now").mockReturnValue(payload.expiresAt)
// L252
vi.spyOn(Date, "now")
// L254
clock.mockRestore()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L107
assert.deepEqual(
            page.archiveList.map((item) => item.archive.id),
            indexList.map((index) => idList[index]),
        )
// L111
assert.equal(page.pagination.hasPreviousPage, previous)
// L112
assert.equal(page.pagination.hasNextPage, next)
// L113
assert.equal(!!page.pagination.previousCursor, previous)
// L114
assert.equal(!!page.pagination.nextCursor, next)
// L119
assert.ok(token)
// L122
assert.equal(payload.revision.collectionRevision, "9007199254740993")
// L131
assert.equal(
        queryList.filter((q) => q.includes("count(DISTINCT")).length,
        1,
    )
// L136
assert.equal(page.pagination.total, 5)
// L144
assert.equal(page.pagination.total, indexList.length)
// L158
assert.equal(page.pagination.total, expected.length)
// L200
assert.ok(mixedToken)
// L205
assert.deepEqual(mixedPayload.position, {
        archiveId: idList[1],
        valueList: ["a", "A"],
    })
// L221
assert.rejects(
        read(mixedToken, { sort: [nameDesc, positionAsc] }),
        stale,
    )
// L225
assert.rejects(
        read(mixedToken, {
            sort: [positionAsc, { ...nameDesc, direction: "asc" }],
        }),
        stale,
    )
// L231
assert.rejects(read(`${token}x`), { status: 400 })
// L232
assert.rejects(read(""), { status: 400 })
// L233
assert.rejects(read(token, { search: "A" }), stale)
// L234
assert.rejects(
        read(
            encodeArchiveCursor({
                ...payload,
                position: { ...payload.position, valueList: [null] },
            }),
        ),
        { status: 400, message: "INVALID_CURSOR" },
    )
// L243
assert.rejects(
        read(
            encodeArchiveCursor({
                ...payload,
                position: { ...payload.position, valueList: [] },
            }),
        ),
        { status: 400 },
    )
// L253
assert.rejects(read(token), stale)
// L255
assert.rejects(
        read(
            encodeArchiveCursor({
                ...payload,
                revision: { ...payload.revision, archiveDataRevision: "0" },
            }),
        ),
        stale,
    )
// L279
assert.ok(deletedPage.archiveList[0].placement.deletedAt instanceof Date)
// L281
assert.rejects(read(token), {
        status: 503,
        message: "ARCHIVE_PROJECTION_STALE",
    })
// L287
assert.rejects(read(), stale)
// L290
assert.rejects(read(token), stale)
// L303
assert.rejects(read(currentToken, mixed), stale)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L22　無法靜態確認 session 的值

```ts
driver.session({ database: "neo4j" })
```

- L23　無法靜態確認 tx 的值

```ts
session.beginTransaction()
```

- L28　無法靜態確認 parentId 的值

```ts
randomUUID()
```

- L29　無法靜態確認 idList 的值

```ts
Array.from({ length: 5 }, () => randomUUID()).sort()
```

- L30　無法靜態確認 modelList 的值

```ts
idList.map((id, index) => ({
        id,
        name: ["B", "A", "A", "C", "D"][index],
        description: null,

        type: "WORK" as const,
        status: "ACTIVE" as const,
        publishedDate: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
    }))
```

- L63　可變測資

```ts
simulateWrite = false
```

- L66　無法靜態確認 driverSession 的值

```ts
driver.session.bind(driver)
```

- L68　無法靜態確認 managed 的值

```ts
ManagedTransaction.fromTransaction(tx)
```

- L71　無法靜態確認 cypher 的值

```ts
typeof query === "object" && "text" in query
                ? query.text
                : String(query)
```

- L75　無法靜態確認 result 的值

```ts
tx.run(query, param)
```

- L87　無法靜態確認 scopedSession 的值

```ts
driverSession()
```

- L91　無法靜態確認 query 的值

```ts
ListArchiveQuerySchema.parse({
        type: "LIST_ARCHIVE",
        scope: { type: "PARENT", parentId },
        pageSize: 2,
        include: { currentFile: true, conceptList: true, conceptCount: true },
    })
```

- L116　無法靜態確認 first 的值

```ts
await read()
```

- L118　無法靜態確認 token 的值

```ts
first.pagination.nextCursor
```

- L120　無法靜態確認 hash 的值

```ts
createArchiveQueryHash(query)
```

- L121　無法靜態確認 payload 的值

```ts
decodeArchiveCursor(token, hash)
```

- L123　無法靜態確認 second 的值

```ts
await read(token)
```

- L124　無法靜態確認 last 的值

```ts
await read(second.pagination.nextCursor)
```

- L126　無法靜態確認 back 的值

```ts
await read(last.pagination.previousCursor)
```

- L128　無法靜態確認 start 的值

```ts
await read(back.pagination.previousCursor)
```

- L142　無法靜態確認 page 的值

```ts
await read(null, { search })
```

- L150　可變測資

```ts
page = await read(null, { sort, pageSize: 1 })
```

- L199　無法靜態確認 mixedToken 的值

```ts
(await read(null, mixed)).pagination.nextCursor
```

- L201　無法靜態確認 mixedPayload 的值

```ts
decodeArchiveCursor(
        mixedToken,
        createArchiveQueryHash({ ...query, ...mixed }),
    )
```

- L209　無法靜態確認 mixedMiddle 的值

```ts
await read(mixedToken, mixed)
```

- L211　無法靜態確認 mixedLast 的值

```ts
await read(mixedMiddle.pagination.nextCursor, mixed)
```

- L213　無法靜態確認 mixedBack 的值

```ts
await read(mixedLast.pagination.previousCursor, mixed)
```

- L252　無法靜態確認 clock 的值

```ts
vi.spyOn(Date, "now").mockReturnValue(payload.expiresAt)
```

- L264　無法靜態確認 rootSearch 的值

```ts
randomUUID()
```

- L271　無法靜態確認 rootQuery 的值

```ts
{
        scope: { type: "ROOT" },
        search: rootSearch,
        archiveType: ["WORK"],
    }
```

- L277　無法靜態確認 deletedPage 的值

```ts
await read(null, { ...rootQuery, showDeleted: true })
```

- L293　無法靜態確認 currentToken 的值

```ts
(await read(null, mixed)).pagination.nextCursor
```
