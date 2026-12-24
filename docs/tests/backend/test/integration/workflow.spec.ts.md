# backend/test/integration/workflow.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　9 / 0 / 9 / 0 / 54

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { beforeAll, expect, test } from "vitest";
import { kernelConfig } from "#app/config/kernel.js"; // backend/src/config/kernel.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { executeKernelTask } from "#app/kernel/execution/executor.js"; // backend/src/kernel/execution/executor.ts
import {
    handleFatalError,
    handleRetryableError,
} from "#app/kernel/execution/failure.js"; // backend/src/kernel/execution/failure.ts
import { createDispatcher, type Task } from "#app/kernel/index.js"; // backend/src/kernel/index.ts
import { archiveAttachWorkflowInputProcessor } from "#app/modules/archive/archive-attach/core/processor/workflow-input.js"; // backend/src/modules/archive/archive-attach/core/processor/workflow-input.ts
import {
    machine,
    WORKFLOW_TYPE,
} from "#app/modules/archive/archive-attach/machine/machine.js"; // backend/src/modules/archive/archive-attach/machine/machine.ts
import { archiveCreateProcessor } from "#app/modules/archive/archive-create/core/processor/create.js"; // backend/src/modules/archive/archive-create/core/processor/create.ts
import {
    machine as createMachine,
    WORKFLOW_TYPE as createType,
} from "#app/modules/archive/archive-create/machine/machine.js"; // backend/src/modules/archive/archive-create/machine/machine.ts
import {
    createWorkflowEngine,
    PrismaWorkflowStore,
    publishWorkflow,
    registerWorkflow,
} from "#app/workflow/index.js"; // backend/src/workflow/index.ts
import { root } from "../support/archive.js"; // backend/test/support/archive.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

```ts
// L33
beforeAll(() => {
    registerWorkflow({ workflowType: WORKFLOW_TYPE, machine });
    registerWorkflow({ workflowType: createType, machine: createMachine });
})
```

<!-- sourceHash 48a5d692bbf1769276232f5955f22038adf9a623e2deb986ba21bdb6215c78db -->

<a id="case-165902acdf370118ea1136e4c6a044db2223ce850fe10c9e33b403fa481e5892"></a>

## concurrent deliveries of one result persist one graph intent and one snapshot

待分析 · backend/test/integration/workflow.spec.ts#L57 列 1

靜態擷取（static）　適用 hooks L33

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L37、L32、L31

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L71
expect(rowList).toMatchObject([
        { id: row.id, workflowResultProcessedAt: expect.any(Date) },
        {
            operation: "GRAPH_INTENT_CREATED",
            payload: { taskName: "archive-attach", payload },
        },
    ])
// L78
expect(
        await prisma.workflowState.findUnique({ where: { id: workflowId } }),
    ).toMatchObject({
        status: "SYNCING_GRAPH",
        snapshot: { value: "SYNCING_GRAPH" },
        lastError: null,
    })
// L90
expect(await prisma.outbox.count({ where })).toBe(2)
// L91
expect(
        await prisma.workflowState.findUnique({ where: { id: workflowId } }),
    ).toMatchObject({
        snapshot: { context: { nextIntent: null } },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L58　無法靜態確認 { workflowId, row, payload } 的值

```ts
await createInput()
```

- L59　無法靜態確認 message 的值

```ts
{
        version: "1.0.0",
        workflowId,
        source: { outboxId: row.id, operation: row.operation },
        result: { status: "SUCCESS", data: payload },
    } as const
```

- L66　無法靜態確認 where 的值

```ts
{ workflowId }
```

- L67　無法靜態確認 rowList 的值

```ts
await prisma.outbox.findMany({
        where,
        orderBy: { id: "asc" },
    })
```

- L38　無法靜態確認 payload 的值

```ts
{ parentList: [root], childArchiveIdList: [randomUUID()] }
```

- L39　無法靜態確認 workflowId 的值

```ts
await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: "ARCHIVE_ATTACH",
        payload,
    })
```

- L44　無法靜態確認 row 的值

```ts
await prisma.outbox.findFirstOrThrow({ where: { workflowId } })
```

- L32　無法靜態確認 engine 的值

```ts
createWorkflowEngine(store)
```

- L31　無法靜態確認 store 的值

```ts
new PrismaWorkflowStore(prisma)
```

<!-- sourceHash 273ad2877df49eb5e5ba904d84dfcee6987086e0568cb0c70e656373492c54e8 -->

<a id="case-42efc48945910a022ce79b606329c29cec6300ffff35092ad4718f16ba7fd59e"></a>

## aborting a transaction releases the result claim and rolls back the transition

待分析 · backend/test/integration/workflow.spec.ts#L97 列 1

靜態擷取（static）　適用 hooks L33

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L37、L31

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L99
expect(
        store.transaction(async (tx) => {
            expect(await tx.claimWorkflowResult(row.id)).toBe(true);
            await tx.updateWorkflowState({
                workflowId,
                status: "FAILED",
                snapshot: {},
            });
            await tx.createOutbox({
                workflowId,
                operation: "ROLLBACK",
                payload: {},
            });
            throw new Error("abort");
        }),
    ).rejects.toThrow("abort")
// L101
expect(await tx.claimWorkflowResult(row.id)).toBe(true)
// L115
expect(await prisma.outbox.findMany()).toMatchObject([
        { id: row.id, workflowResultProcessedAt: null },
    ])
// L118
expect(
        await prisma.workflowState.findUnique({ where: { id: workflowId } }),
    ).toMatchObject({
        status: "INIT",
        snapshot: null,
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L98　無法靜態確認 { workflowId, row } 的值

```ts
await createInput()
```

- L38　無法靜態確認 payload 的值

```ts
{ parentList: [root], childArchiveIdList: [randomUUID()] }
```

- L39　無法靜態確認 workflowId 的值

```ts
await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: "ARCHIVE_ATTACH",
        payload,
    })
```

- L44　無法靜態確認 row 的值

```ts
await prisma.outbox.findFirstOrThrow({ where: { workflowId } })
```

- L31　無法靜態確認 store 的值

```ts
new PrismaWorkflowStore(prisma)
```

<!-- sourceHash 9357a695e486118e8aced0100bc1452e68428989bf1922b36f65577ac748533f -->

<a id="case-0b136ce22d98bc5398e81b4ae1d10ea012f4b04ee64910737610d293eda6c1f4"></a>

## unknown workflow records a durable error without overwriting the previous state

待分析 · backend/test/integration/workflow.spec.ts#L125 列 1

靜態擷取（static）　適用 hooks L33

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L37、L32、L31

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L137
expect(
        await prisma.workflowState.findUnique({ where: { id: workflowId } }),
    ).toMatchObject({
        status: "INIT",
        snapshot: null,
        lastError: expect.stringContaining("MISSING"),
    })
// L144
expect(await prisma.outbox.count()).toBe(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L126　無法靜態確認 { workflowId, row } 的值

```ts
await createInput()
```

- L38　無法靜態確認 payload 的值

```ts
{ parentList: [root], childArchiveIdList: [randomUUID()] }
```

- L39　無法靜態確認 workflowId 的值

```ts
await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: "ARCHIVE_ATTACH",
        payload,
    })
```

- L44　無法靜態確認 row 的值

```ts
await prisma.outbox.findFirstOrThrow({ where: { workflowId } })
```

- L32　無法靜態確認 engine 的值

```ts
createWorkflowEngine(store)
```

- L31　無法靜態確認 store 的值

```ts
new PrismaWorkflowStore(prisma)
```

<!-- sourceHash 3c6b65dcd2a03df0f3c25adbd5b5ef676a0a4f1385e512ecc062fc327804858b -->

<a id="case-6f40317a104df93fbb266570830f9d61877d3c7df14bf5f39e10e1d2a60b4ad5"></a>

## parallel dispatch skips future work and quarantines an unrouteable record

待分析 · backend/test/integration/workflow.spec.ts#L146 列 1

靜態擷取（static）　適用 hooks L33

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "list",
    "line": 159,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L37、L47

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L162
expect(list).toMatchObject([
        { metadata: { outboxId: row.id }, context: { workflowId }, payload },
    ])
// L165
expect(
        await prisma.outbox.findMany({ orderBy: { id: "asc" } }),
    ).toMatchObject([
        {
            id: row.id,
            status: "PROCESSING",
            processingId: list[0].metadata.processingId,
        },
        { id: invalid.id, status: "FAILED", processingId: null },
        { id: future.id, status: "PENDING" },
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L147　無法靜態確認 { row, workflowId, payload } 的值

```ts
await createInput()
```

- L148　無法靜態確認 invalid 的值

```ts
await prisma.outbox.create({
        data: { operation: "INVALID", payload: {} },
    })
```

- L151　無法靜態確認 future 的值

```ts
await prisma.outbox.create({
        data: {
            operation: "LATER",
            payload: {},
            workflowId,
            scheduledAt: new Date(Date.now() + 3600000),
        },
    })
```

- L160　無法靜態確認 dispatch 的值

```ts
collectDispatch(list)
```

- L38　無法靜態確認 payload 的值

```ts
{ parentList: [root], childArchiveIdList: [randomUUID()] }
```

- L39　無法靜態確認 workflowId 的值

```ts
await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: "ARCHIVE_ATTACH",
        payload,
    })
```

- L44　無法靜態確認 row 的值

```ts
await prisma.outbox.findFirstOrThrow({ where: { workflowId } })
```

<!-- sourceHash 41f6067178a125941f358ff037ffa4dfa32502b9a23cf27cf084b48acea122a4 -->

<a id="case-c665e7eee0708a2f0dd65fb94ca9316f97d239cf95781c495ec22413ac555a54"></a>

## queue outage releases the lease and a later dispatch can reclaim the task

待分析 · backend/test/integration/workflow.spec.ts#L177 列 1

靜態擷取（static）　適用 hooks L33

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "list",
    "line": 195,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L37、L47

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L187
expect.soft(dispatch()).rejects.toThrow("queue offline")
// L188
expect(
        await prisma.outbox.findUnique({ where: { id: row.id } }),
    ).toMatchObject({
        status: "PENDING",
        processingId: null,
        processingStartedAt: null,
    })
// L197
expect(list).toMatchObject([{ metadata: { outboxId: row.id } }])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L178　無法靜態確認 { row } 的值

```ts
await createInput()
```

- L179　無法靜態確認 dispatch 的值

```ts
createDispatcher({
        config: kernelConfig,
        taskQueue: {
            async addBulk() {
                throw new Error("queue offline");
            },
        },
    })
```

- L38　無法靜態確認 payload 的值

```ts
{ parentList: [root], childArchiveIdList: [randomUUID()] }
```

- L39　無法靜態確認 workflowId 的值

```ts
await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: "ARCHIVE_ATTACH",
        payload,
    })
```

- L44　無法靜態確認 row 的值

```ts
await prisma.outbox.findFirstOrThrow({ where: { workflowId } })
```

<!-- sourceHash 2d42ce377525bc2e043210415e2bc51fcc4907021c160e7fe1a22b734fe24549 -->

<a id="case-19940a644f2157e03600c153798ef82d9aa0b548a5628a184e63804e9d8859e8"></a>

## expired lease is reclaimed and stale ownership cannot fail the new attempt

待分析 · backend/test/integration/workflow.spec.ts#L199 列 1

靜態擷取（static）　適用 hooks L33

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "list",
    "line": 211,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L37、L47

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L213
expect(list).toHaveLength(1)
// L214
expect(list[0].metadata.processingId).not.toBe(oldId)
// L216
expect(await prisma.outbox.findUnique({ where })).toMatchObject({
        status: "PROCESSING",
        attempts: 1,
        processingId: list[0].metadata.processingId,
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L200　無法靜態確認 { row } 的值

```ts
await createInput()
```

- L201　無法靜態確認 oldId 的值

```ts
randomUUID()
```

- L202　無法靜態確認 where 的值

```ts
{ id: row.id }
```

- L38　無法靜態確認 payload 的值

```ts
{ parentList: [root], childArchiveIdList: [randomUUID()] }
```

- L39　無法靜態確認 workflowId 的值

```ts
await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: "ARCHIVE_ATTACH",
        payload,
    })
```

- L44　無法靜態確認 row 的值

```ts
await prisma.outbox.findFirstOrThrow({ where: { workflowId } })
```

<!-- sourceHash eb9515dffa37c1221c9da7076248d8a161449689bfd7523a30a5514b3b5a1085 -->

<a id="case-8b8e945775634c93cef7f9585b589d3fb4cbc5c11e010b9aa36071d6737de422"></a>

## unavailable result stream schedules retry, then exhausts attempts

待分析 · backend/test/integration/workflow.spec.ts#L222 列 1

靜態擷取（static）　適用 hooks L33

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "list",
    "line": 224,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L37、L47

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L233
expect(failed).toMatchObject({
        attempts: 1,
        status: "PENDING",
        processingId: null,
        lastError: expect.stringContaining("unavailable"),
    })
// L239
expect(failed.scheduledAt!.getTime()).toBeGreaterThan(
        failed.updatedAt.getTime(),
    )
// L248
expect(await prisma.outbox.findUnique({ where })).toMatchObject({
        status: "FAILED",
        attempts: kernelConfig.maxAttempts,
        scheduledAt: null,
        processingId: null,
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L223　無法靜態確認 { row } 的值

```ts
await createInput()
```

- L226　無法靜態確認 where 的值

```ts
{ id: row.id }
```

- L232　無法靜態確認 failed 的值

```ts
await prisma.outbox.findUniqueOrThrow({ where })
```

- L38　無法靜態確認 payload 的值

```ts
{ parentList: [root], childArchiveIdList: [randomUUID()] }
```

- L39　無法靜態確認 workflowId 的值

```ts
await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: "ARCHIVE_ATTACH",
        payload,
    })
```

- L44　無法靜態確認 row 的值

```ts
await prisma.outbox.findFirstOrThrow({ where: { workflowId } })
```

<!-- sourceHash 8556b1272f26af1cd4b3c37bd3ac8ee58711b04ac45c7e8b4fcd4a78d9405054 -->

<a id="case-ceb46fdcc1b45e8642fbf7dc0bd15e77710a90c1bfa4172a2b6d2d45905b71e9"></a>

## redelivery after result publication failure must not duplicate a created archive

待分析 · backend/test/integration/workflow.spec.ts#L255 列 1

靜態擷取（static）　適用 hooks L33

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "list",
    "line": 262,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L47、L32、L31

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L278
expect(
        await prisma.outbox.findUnique({ where: { id: row.id } }),
    ).toMatchObject({
        status: "COMPLETED",
    })
// L283
expect({
        archives: await prisma.archive.count(),
        intents: await prisma.searchSyncOutbox.count(),
    }).toEqual({ archives: 1, intents: 1 })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L256　無法靜態確認 workflowId 的值

```ts
await publishWorkflow({
        workflowType: createType,
        operation: "ARCHIVE_CREATE",
        payload: { name: "Once", type: "WORK", parentList: [] },
    })
```

- L261　無法靜態確認 row 的值

```ts
await prisma.outbox.findFirstOrThrow({ where: { workflowId } })
```

- L263　無法靜態確認 dispatch 的值

```ts
collectDispatch(list)
```

- L32　無法靜態確認 engine 的值

```ts
createWorkflowEngine(store)
```

- L31　無法靜態確認 store 的值

```ts
new PrismaWorkflowStore(prisma)
```

<!-- sourceHash 74c45443a04743cb47b9e2a1e8a62c0c7ea6b578e4475cc6b7ba8724f60ebb8a -->

<a id="case-60be517742f865278690d97c9cf07758e0a4bb7ca5084c44b2c5f7b66385bdf7"></a>

## concurrent dispatchers cannot claim the same pending task twice

待分析 · backend/test/integration/workflow.spec.ts#L288 列 1

靜態擷取（static）　適用 hooks L33

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "list",
    "line": 290,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L37、L47

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L293
expect(list).toMatchObject([{ metadata: { outboxId: row.id } }])
// L294
expect(
        await prisma.outbox.findUnique({ where: { id: row.id } }),
    ).toMatchObject({
        processingId: list[0].metadata.processingId,
        status: "PROCESSING",
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L289　無法靜態確認 { row } 的值

```ts
await createInput()
```

- L291　無法靜態確認 dispatch 的值

```ts
collectDispatch(list)
```

- L38　無法靜態確認 payload 的值

```ts
{ parentList: [root], childArchiveIdList: [randomUUID()] }
```

- L39　無法靜態確認 workflowId 的值

```ts
await publishWorkflow({
        workflowType: WORKFLOW_TYPE,
        operation: "ARCHIVE_ATTACH",
        payload,
    })
```

- L44　無法靜態確認 row 的值

```ts
await prisma.outbox.findFirstOrThrow({ where: { workflowId } })
```
