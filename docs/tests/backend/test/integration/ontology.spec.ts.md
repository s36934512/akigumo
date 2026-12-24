# backend/test/integration/ontology.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　6 / 0 / 6 / 0 / 16

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { deleteConceptList } from "#app/modules/ontology/ontology-delete/core/service.js"; // backend/src/modules/ontology/ontology-delete/core/service.ts
import { updateConceptList } from "#app/modules/ontology/ontology-editor/core/service.js"; // backend/src/modules/ontology/ontology-editor/core/service.ts
import { ListConceptQuerySchema } from "#app/modules/ontology/ontology-query/query/list-concept/schema.js"; // backend/src/modules/ontology/ontology-query/query/list-concept/schema.ts
import { listConcept } from "#app/modules/ontology/ontology-query/query/list-concept/service.js"; // backend/src/modules/ontology/ontology-query/query/list-concept/service.ts
import { createConceptBatch } from "#app/modules/ontology/ontology-registry/core/service.js"; // backend/src/modules/ontology/ontology-registry/core/service.ts
import { ResponseSchema } from "#app/modules/ontology/ontology-relationship/api/schema.js"; // backend/src/modules/ontology/ontology-relationship/api/schema.ts
import { ontologyRelationshipProcessor } from "#app/modules/ontology/ontology-relationship/core/processors/relationship.js"; // backend/src/modules/ontology/ontology-relationship/core/processors/relationship.ts
import {
    getNeighborsStructure,
    getRootStructure,
} from "#app/modules/ontology/ontology-resolver/core/service.js"; // backend/src/modules/ontology/ontology-resolver/core/service.ts
import { seedArchive } from "../support/archive.js"; // backend/test/support/archive.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash df3b98f581e762ff21b3a5333679ee3cbcbb325f423fc9b5d7e4e42ea9bcfca6 -->

<a id="case-a7824a3196af2068405c91744f9ef5bad1bb0fe2d52565080fbe4959ab3c8c6f"></a>

## concurrent registration of the same name produces one entity and one search task

待分析 · backend/test/integration/ontology.spec.ts#L20 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "input",
    "line": 21,
    "value": [
      {
        "name": "Cloud",
        "metadata": {
          "rank": 1
        }
      }
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L28
expect(idList).toHaveLength(1)
// L29
expect(await prisma.concept.findMany()).toMatchObject([
        { id: idList[0], name: "Cloud", metadata: { rank: 1 } },
    ])
// L32
expect(await prisma.searchSyncOutbox.findMany()).toMatchObject([
        { entityType: "CONCEPT", entityId: idList[0], operation: "UPSERT" },
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L22　無法靜態確認 idList 的值

```ts
(
        await Promise.all([
            createConceptBatch(input),
            createConceptBatch(input),
        ])
    ).flat()
```

<!-- sourceHash b50ec3b0036d46d77a1f060de2d3431d40638c6d3b32e43b7364ac55f2b1db6f -->

<a id="case-29b413c63b5a1184deaa36f47c954406b2b3d4a2f9876f0fd14bf9320d9762e3"></a>

## missing batch edit target rolls back peer edits and search intents

待分析 · backend/test/integration/ontology.spec.ts#L36 列 1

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
// L38
expect(
        updateConceptList([
            { id, name: "Changed" },
            { id: randomUUID(), name: "Missing" },
        ]),
    ).rejects.toMatchObject({ code: "P2025" })
// L44
expect(await prisma.concept.findUnique({ where: { id } })).toMatchObject({
        name: "Original",
    })
// L47
expect(await prisma.searchSyncOutbox.count()).toBe(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L37　無法靜態確認 [id] 的值

```ts
await createConceptBatch([{ name: "Original" }])
```

<!-- sourceHash 3efba8e034ce532b96238a2abc34ec78f5a199e5a1105bd7ec1dd9326d905cdf -->

<a id="case-fb9ba3ca50aa69cc13e426997c2f5c19abf7f1be3b2726fcdbc13a0fb7be4c23"></a>

## soft delete is idempotent, search is insensitive and deleted rows are opt-in

待分析 · backend/test/integration/ontology.spec.ts#L49 列 1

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
// L62
expect(await query()).toMatchObject({
        conceptList: [{ name: "Cloud" }],
        pagination: { total: 2, hasNextPage: true },
    })
// L66
expect(await deleteConceptList([id])).toEqual([id])
// L67
expect(await deleteConceptList([id])).toEqual([])
// L68
expect((await query(false, 2)).conceptList).toEqual([])
// L69
expect(await query(true, 2)).toMatchObject({
        conceptList: [{ id, deletedAt: expect.any(Date) }],
        pagination: { total: 2, hasNextPage: false },
    })
// L73
expect(
        await prisma.searchSyncOutbox.findMany({
            where: { entityId: id },
            orderBy: { id: "asc" },
        }),
    ).toMatchObject([
        { operation: "UPSERT" },
        { operation: "UPSERT" },
        { operation: "DELETE" },
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L50　無法靜態確認 [id] 的值

```ts
await createConceptBatch([{ name: "Sky" }])
```

<!-- sourceHash 5cd1fd232c40cfa6b472847187c9128ab002b052766c4af0cde78404841fe0f5 -->

<a id="case-27d701046829a491133f6199b06d06b7a0df6094aa495bcfde24e85feb669b6a"></a>

## numeric neighbor cursor traverses 2 before 10 and filters deleted statements

待分析 · backend/test/integration/ontology.spec.ts#L103 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L84

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L112
expect(first.pagination).toEqual({ nextCursor: "2-0", hasNextPage: true })
// L113
expect(first.statementList).toHaveLength(1)
// L114
expect(first.statementList[0].participantList).toEqual(
        expect.arrayContaining([
            { conceptId: subject, role: "SUBJECT" },
            { conceptId: key, role: "KEY" },
            { conceptId: value, role: "VALUE" },
        ]),
    )
// L122
expect(next).toMatchObject({
        statementList: [{ statementId: "10-1-2" }],
        pagination: { hasNextPage: false, nextCursor: null },
    })
// L126
expect(
        (
            await getNeighborsStructure({
                ...input,
                cursor: "2-0",
                showDeleted: true,
            })
        ).pagination.nextCursor,
    ).toBe("3")
// L135
expect(
        getNeighborsStructure({ ...input, cursor: "2--1" }),
    ).rejects.toThrow("Invalid statement cursor")
// L138
expect(
        getNeighborsStructure({ ...input, cursor: "9007199254740993" }),
    ).rejects.toThrow("safe integer")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L104　無法靜態確認 { subject, key, value } 的值

```ts
await seedStatement()
```

- L105　無法靜態確認 input 的值

```ts
{
        operation: "NEIGHBORS" as const,
        conceptId: subject,
        limit: 1,
        showDeleted: false,
    }
```

- L111　無法靜態確認 first 的值

```ts
await getNeighborsStructure(input)
```

- L121　無法靜態確認 next 的值

```ts
await getNeighborsStructure({ ...input, cursor: "2-0" })
```

- L85　無法靜態確認 [subject, key, value, isolated] 的值

```ts
Array.from({ length: 4 }, () =>
        randomUUID(),
    )
```

- L88　無法靜態確認 archive 的值

```ts
await seedArchive("Attached")
```

<!-- sourceHash d9beed8c7343bd8c4c95ceab1d3e214268f78bccce8eaa45fec34087f7714d53 -->

<a id="case-5e11290a6248cec274ccf00568518fd1f4c1864d40d337cb4ef3fba945ac9cca"></a>

## root categories separate isolated and key-only concepts

待分析 · backend/test/integration/ontology.spec.ts#L142 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "page",
    "line": 144,
    "value": {
      "page": 1,
      "pageSize": 10
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L84

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L145
expect(
        await getRootStructure({
            operation: "ROOT",
            isolated: page,
            keyOnly: page,
            showDeleted: false,
        }),
    ).toMatchObject({
        isolated: { nodeList: [{ id: isolated }], pagination: { total: 1 } },
        keyOnly: { nodeList: [{ id: key }], pagination: { total: 1 } },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L143　無法靜態確認 { isolated, key } 的值

```ts
await seedStatement()
```

- L85　無法靜態確認 [subject, key, value, isolated] 的值

```ts
Array.from({ length: 4 }, () =>
        randomUUID(),
    )
```

- L88　無法靜態確認 archive 的值

```ts
await seedArchive("Attached")
```

<!-- sourceHash 1dcd51565e9771227f249186f0e1b7767286b15d50a2a3167b555babde0d0b95 -->

<a id="case-69233e133ba5822baf92b7017dd4f952c70d017b24659111fe01400c60b8c4ee"></a>

## relationship response hydrates key, subject, value and direct Archive with relationship properties

待分析 · backend/test/integration/ontology.spec.ts#L157 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L84

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L162
expect(result.archiveList.map((a) => a.id)).toEqual([archive])
// L163
expect(result.conceptList.map((c) => c.id).sort()).toEqual(
        [subject, key, value].sort(),
    )
// L166
expect(result.statementList).toContainEqual(
        expect.objectContaining({
            type: "PAIR",
            keyConceptId: key,
            subject: { entityType: "CONCEPT", id: subject },
            valueList: [{ entityType: "CONCEPT", id: value }],
        }),
    )
// L174
expect(result.relationshipList).toMatchObject([
        {
            type: "HAS_CONCEPT",
            source: { id: archive, entityType: "ARCHIVE" },
            target: { id: value, entityType: "CONCEPT" },
            propertyMap: { source: "manual" },
        },
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L158　無法靜態確認 { subject, key, value, archive } 的值

```ts
await seedStatement()
```

- L159　無法靜態確認 result 的值

```ts
ResponseSchema.parse(
        await ontologyRelationshipProcessor({ conceptId: value }),
    )
```

- L85　無法靜態確認 [subject, key, value, isolated] 的值

```ts
Array.from({ length: 4 }, () =>
        randomUUID(),
    )
```

- L88　無法靜態確認 archive 的值

```ts
await seedArchive("Attached")
```
