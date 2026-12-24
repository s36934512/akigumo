# backend/test/integration/equivalence.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 6

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { getArchiveByConcept } from "#app/modules/archive/archive-by-concept/core/service.js"; // backend/src/modules/archive/archive-by-concept/core/service.ts
import { ListArchiveQuerySchema } from "#app/modules/archive/archive-query/contracts/query/list-archive.js"; // backend/src/modules/archive/archive-query/contracts/query/list-archive.ts
import { listArchive } from "#app/modules/archive/archive-query/query/list-archive/service.js"; // backend/src/modules/archive/archive-query/query/list-archive/service.ts
import {
    getEquivalence,
    resolveEquivalentConceptIdList,
} from "#app/modules/ontology/ontology-equivalence/core/service.js"; // backend/src/modules/ontology/ontology-equivalence/core/service.ts
import { getNeighborsStructure } from "#app/modules/ontology/ontology-resolver/core/service.js"; // backend/src/modules/ontology/ontology-resolver/core/service.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 6be335c902eede151cd75d663548d30544b0dc915361282171f642516d723ab4 -->

<a id="case-057e7778e87909770401e47da1400d869e21a238d6f3b6fef9a787ea9fdf4eee"></a>

## expands each condition before filtering, counting and paging

待分析 · backend/test/integration/equivalence.spec.ts#L14 列 1

靜態擷取（static）　適用 hooks 未辨識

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
// L46
expect(await resolveEquivalentConceptIdList([a, b, a])).toEqual(
        [a, b, c].sort(),
    )
// L49
expect((await getEquivalence(a)).memberList).toEqual(
        expect.arrayContaining([
            expect.objectContaining({ id: b, direct: true }),
            expect.objectContaining({ id: c, direct: false }),
        ]),
    )
// L55
expect(
        await getArchiveByConcept({ conceptId: a, showDeleted: false }),
    ).toHaveLength(0)
// L58
expect(
        await getArchiveByConcept({
            conceptId: a,
            showDeleted: false,
            includeEquivalent: true,
        }),
    ).toHaveLength(3)
// L73
expect(first.pagination.total).toBe(2)
// L74
expect(first.archiveList[0].archive.id).toBe(x)
// L76
expect((await listArchive(next)).archiveList[0].archive.id).toBe(y)
// L85
expect(page.statementList[0].participantList).toContainEqual({
        conceptId: c,
        role: "KEY",
    })
// L89
expect(page.pagination.nextCursor).toBeTruthy()
// L94
expect(listArchive(next)).rejects.toThrow(/CURSOR/)
// L95
expect(
        getNeighborsStructure({
            ...input,
            cursor: page.pagination.nextCursor ?? "",
        }),
    ).rejects.toThrow(/CURSOR/)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L15　無法靜態確認 [a, b, c, d, e, x, y, z, g] 的值

```ts
Array.from({ length: 9 }, () =>
        randomUUID(),
    )
```

- L65　無法靜態確認 query 的值

```ts
ListArchiveQuerySchema.parse({
        type: "LIST_ARCHIVE",
        scope: { type: "ROOT" },
        pageSize: 1,
        includeEquivalent: true,
        conceptFilter: { and: [a, d], or: [a, e], not: [e] },
    })
```

- L72　無法靜態確認 first 的值

```ts
await listArchive(query)
```

- L75　無法靜態確認 next 的值

```ts
{ ...query, cursor: first.pagination.nextCursor }
```

- L77　無法靜態確認 input 的值

```ts
{
        operation: "NEIGHBORS" as const,
        conceptId: a,
        includeEquivalent: true,
        showDeleted: false,
        limit: 1,
    }
```

- L84　無法靜態確認 page 的值

```ts
await getNeighborsStructure(input)
```
