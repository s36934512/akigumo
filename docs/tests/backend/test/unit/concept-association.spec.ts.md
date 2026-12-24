# backend/test/unit/concept-association.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 28

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { createActor } from "xstate";
import { ZodError } from "zod";
import { TaskSchema } from "#app/kernel/index.js"; // backend/src/kernel/index.ts
import { archiveConceptProcessor } from "#app/modules/archive/archive-concept/core/processor/archive-concept.js"; // backend/src/modules/archive/archive-concept/core/processor/archive-concept.ts
import { machine as archiveMachine } from "#app/modules/archive/archive-concept/machine/machine.js"; // backend/src/modules/archive/archive-concept/machine/machine.ts
import { createGraphSyncProcessor } from "#app/modules/graph/graph-sync/index.js"; // backend/src/modules/graph/graph-sync/index.ts
import { conceptAssociationTask } from "#app/modules/graph/graph-sync/task/concept-association.js"; // backend/src/modules/graph/graph-sync/task/concept-association.ts
import { ontologyAssociationProcessor } from "#app/modules/ontology/ontology-association/core/processor/association.js"; // backend/src/modules/ontology/ontology-association/core/processor/association.ts
import { machine as ontologyMachine } from "#app/modules/ontology/ontology-association/machine/machine.js"; // backend/src/modules/ontology/ontology-association/machine/machine.ts
import { ConceptAssociationSyncSchema } from "#app/modules/ontology/schema/index.js"; // backend/src/modules/ontology/schema/index.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 05d7701f8c5d30e88fab9fe3ca9d9374185c757b33863373677dec0c9461d167 -->

<a id="case-9c98b10e4c81ad525a88324db0f03f5d9828f7faee9f4b29c9fe566dc024112f"></a>

## accepts minimal concepts and associations to existing concepts

待分析 · backend/test/unit/concept-association.spec.ts#L32 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L28、L30、L15、L27、L26、L29

### Mock 設定

```ts
// L20
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        $transaction: (run: (tx: typeof transaction) => Promise<void>) => run(transaction),
    },
}))
// L15
vi.hoisted(() => ({
    concept: { createMany: vi.fn() },
    searchSyncOutbox: { createMany: vi.fn() },
}))
// L16
vi.fn()
// L17
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L34
expect(
            conceptAssociationTask.execute({
                conceptPool: pool,
                associationList,
            }),
        ).resolves.toMatchObject({
            payload: { taskList: associationList },
        })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L28　無法靜態確認 conceptPool 的值

```ts
[{ id, name: "Cloud" }]
```

- L30　無法靜態確認 associationList 的值

```ts
[{ targetId, conceptIdList }]
```

- L15　無法靜態確認 transaction 的值

```ts
vi.hoisted(() => ({
    concept: { createMany: vi.fn() },
    searchSyncOutbox: { createMany: vi.fn() },
}))
```

- L27　無法靜態確認 id 的值

```ts
randomUUID()
```

- L26　無法靜態確認 targetId 的值

```ts
randomUUID()
```

- L29　無法靜態確認 conceptIdList 的值

```ts
[id]
```

<!-- sourceHash dd0830f96187e541d39f0bcd52a17a8bc4a5c5a05e970f646926a6cc84254301 -->

<a id="case-734e63042c20d502effc1e9468c9c232de7021562e2b130c378c0bbe7f14c187"></a>

## rejects invalid association payload %#

待分析 · backend/test/unit/concept-association.spec.ts#L45 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L30、L28、L27、L26、L29、L15

### Mock 設定

```ts
// L20
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        $transaction: (run: (tx: typeof transaction) => Promise<void>) => run(transaction),
    },
}))
// L15
vi.hoisted(() => ({
    concept: { createMany: vi.fn() },
    searchSyncOutbox: { createMany: vi.fn() },
}))
// L16
vi.fn()
// L17
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L56
expect(conceptAssociationTask.execute(payload)).rejects.toThrow(ZodError)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L45　無法靜態確認 參數表 的值

```ts
[
    { associationList },
    { conceptPool },
    { conceptPool: [{ name: "Cloud" }], associationList },
    { conceptPool: [{ id }], associationList },
    { conceptPool: [{ id, name: " " }], associationList },
    { conceptPool, associationList: [{ archiveId: targetId, conceptIdList }] },
    { conceptPool, associationList: [{ conceptId: targetId, conceptIdList }] },
    { conceptPool, associationList: [{ targetId }] },
    { conceptPool, associationList: [{ targetId, conceptIdList: ["invalid"] }] },
]
```

- L30　無法靜態確認 associationList 的值

```ts
[{ targetId, conceptIdList }]
```

- L28　無法靜態確認 conceptPool 的值

```ts
[{ id, name: "Cloud" }]
```

- L27　無法靜態確認 id 的值

```ts
randomUUID()
```

- L26　無法靜態確認 targetId 的值

```ts
randomUUID()
```

- L29　無法靜態確認 conceptIdList 的值

```ts
[id]
```

- L15　無法靜態確認 transaction 的值

```ts
vi.hoisted(() => ({
    concept: { createMany: vi.fn() },
    searchSyncOutbox: { createMany: vi.fn() },
}))
```

<!-- sourceHash 7c6f13959e715fb9c53cfc0ed6987879f11fe667ac8bbdd6ce0dc4fe7cd581aa -->

<a id="case-525bdfd0ed67176e46bc1ad58d664a229d69a9f1843737b377fd476e10a2d4d6"></a>

## creates a concept and syncs its %s association

待分析 · backend/test/unit/concept-association.spec.ts#L59 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 59,
    "value": [
      "Archive",
      "Concept"
    ]
  },
  {
    "name": "concept",
    "line": 62,
    "value": {
      "name": "Cloud",
      "description": "Sky",
      "metadata": {
        "rank": 1
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L29、L26、L15、L27

### Mock 設定

```ts
// L117
vi.fn()
// L20
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: {
        $transaction: (run: (tx: typeof transaction) => Promise<void>) => run(transaction),
    },
}))
// L15
vi.hoisted(() => ({
    concept: { createMany: vi.fn() },
    searchSyncOutbox: { createMany: vi.fn() },
}))
// L16
vi.fn()
// L17
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L92
expect(transaction.concept.createMany).toHaveBeenLastCalledWith({
            data: [{ ...concept, id: createdId }],
        })
// L95
expect(transaction.searchSyncOutbox.createMany).toHaveBeenLastCalledWith({
            data: [{ entityType: "CONCEPT", entityId: createdId, operation: "UPSERT" }],
        })
// L99
expect(result).toEqual({
            conceptPool: [{ id: createdId, name: concept.name }],
            associationList: taskList,
        })
// L113
expect(intent).toEqual({
            operation: "GRAPH_INTENT_CREATED",
            payload: { taskName: "concept-association", payload: result },
        })
// L125
expect(publish).toHaveBeenCalledWith({
            version: "1.0.0",
            workflowId: task.context.workflowId,
            intentOutboxId: 2n,
            operation: "CONCEPT_ASSOCIATION",
            operationVersion: "1.0.0",
            payload: {
                conceptPool: [{ conceptId: createdId, conceptProps: { name: concept.name } }],
                taskList,
            },
        })
// L138
expect(actor.getSnapshot().value).toBe("SUCCESS")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L63　無法靜態確認 input 的值

```ts
{ conceptIdList, newConceptList: [concept] }
```

- L64　無法靜態確認 task 的值

```ts
TaskSchema.parse({
            payload: [
                target === "Archive"
                    ? { ...input, archiveId: targetId }
                    : { ...input, conceptId: targetId },
            ],
            metadata: { version: "1.0.0", outboxId: 1n, priority: 1, processingId: randomUUID() },
            context: {
                workflowId: randomUUID(),
                sourceOutboxId: null,
                operation:
                    target === "Archive"
                        ? archiveConceptProcessor.name
                        : ontologyAssociationProcessor.name,
            },
        })
```

- L81　無法靜態確認 result 的值

```ts
target === "Archive"
                ? await archiveConceptProcessor.logic({
                      ...task,
                      payload: archiveConceptProcessor.inputSchema.parse(task.payload),
                  })
                : await ontologyAssociationProcessor.logic({
                      ...task,
                      payload: ontologyAssociationProcessor.inputSchema.parse(task.payload),
                  })
```

- L90　無法靜態確認 data 的值

```ts
ConceptAssociationSyncSchema.parse(result)
```

- L91　無法靜態確認 createdId 的值

```ts
data.conceptPool[0].id
```

- L98　無法靜態確認 taskList 的值

```ts
[{ targetId, conceptIdList: [createdId, id] }]
```

- L104　無法靜態確認 actor 的值

```ts
createActor(target === "Archive" ? archiveMachine : ontologyMachine).start()
```

- L112　無法靜態確認 intent 的值

```ts
actor.getSnapshot().context.nextIntent
```

- L117　無法靜態確認 publish 的值

```ts
vi.fn()
```

- L118　無法靜態確認 processor 的值

```ts
createGraphSyncProcessor({ publish })
```

- L119　無法靜態確認 outbox 的值

```ts
JSON.parse(JSON.stringify(intent))
```

- L29　無法靜態確認 conceptIdList 的值

```ts
[id]
```

- L26　無法靜態確認 targetId 的值

```ts
randomUUID()
```

- L15　無法靜態確認 transaction 的值

```ts
vi.hoisted(() => ({
    concept: { createMany: vi.fn() },
    searchSyncOutbox: { createMany: vi.fn() },
}))
```

- L27　無法靜態確認 id 的值

```ts
randomUUID()
```
