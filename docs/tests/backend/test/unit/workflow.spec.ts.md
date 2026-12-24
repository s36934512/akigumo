# backend/test/unit/workflow.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　5 / 0 / 5 / 0 / 12

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { createActor } from "xstate";
import {
    GraphOperationResultSchema,
    WorkflowResultSchema,
} from "#app/contracts/index.js"; // backend/src/contracts/index.ts
import { decodeStreamMessage } from "#app/infrastructure/redis-stream/decoder.js"; // backend/src/infrastructure/redis-stream/decoder.ts
import { NonRetryableError } from "#app/kernel/execution/error.js"; // backend/src/kernel/execution/error.ts
import { toErrorDetail } from "#app/kernel/execution/error-detail.js"; // backend/src/kernel/execution/error-detail.ts
import { machine } from "#app/modules/archive/archive-attach/machine/machine.js"; // backend/src/modules/archive/archive-attach/machine/machine.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 4398d09cc59e684400e38427e4e67497ebb09aaf2116b41d79ca4506f766b267 -->

<a id="case-5c487099fb63f74f3ca006739cf6808645c0e55281a2609e328ed8a10d9d844f"></a>

## graph acknowledgement clears intent but only the operation result completes attach

待分析 · backend/test/unit/workflow.spec.ts#L19 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L14

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L22
expect(actor.getSnapshot().context.nextIntent).toEqual({
        operation: "GRAPH_INTENT_CREATED",
        payload: { taskName: "archive-attach", payload: data },
    })
// L27
expect(actor.getSnapshot()).toMatchObject({
        value: "SYNCING_GRAPH",
        context: { nextIntent: null },
    })
// L32
expect(actor.getSnapshot()).toMatchObject({
        status: "done",
        value: "SUCCESS",
        context: { nextIntent: null },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L20　無法靜態確認 actor 的值

```ts
createActor(machine).start()
```

- L14　無法靜態確認 data 的值

```ts
{
    parentList: [{ type: "ROOT" as const }],
    childArchiveIdList: [randomUUID()],
}
```

<!-- sourceHash 714eca06f984279df064f373ff934c811f9128d60a7d1295631748c7db05ffa7 -->

<a id="case-c6fa51a38da8562954fc6448271890f583a433fb618c8a5abe4d400b9271454e"></a>

## out of order graph completion fails closed, late input cannot revive the actor

待分析 · backend/test/unit/workflow.spec.ts#L38 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L14

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L42
expect(actor.getSnapshot()).toMatchObject({
        value: "FAILED",
        status: "done",
        context: { nextIntent: null },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L39　無法靜態確認 actor 的值

```ts
createActor(machine).start()
```

- L14　無法靜態確認 data 的值

```ts
{
    parentList: [{ type: "ROOT" as const }],
    childArchiveIdList: [randomUUID()],
}
```

<!-- sourceHash ac56841b841bd07f2c5e8e5dfa0461b04943611922e1cb3d834a9779a17ddda9 -->

<a id="case-49a6b907c35568dd8745295b84d3a0d4a66752e1defd9e4a80e5792953fc06b7"></a>

## terminal graph failure preserves error details without scheduling another write

待分析 · backend/test/unit/workflow.spec.ts#L48 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "error",
    "line": 51,
    "value": {
      "code": "PARENT_MISSING",
      "message": "parent missing"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L14

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L53
expect(actor.getSnapshot()).toMatchObject({
        value: "FAILED",
        context: { error, nextIntent: null },
    })
// L57
expect(toErrorDetail(new NonRetryableError("worker", error))).toEqual(
        error,
    )
// L60
expect(toErrorDetail(new NonRetryableError("worker", 42))).toEqual({
        code: "KERNEL_NON_RETRYABLE_ERROR",
        message: "worker",
        details: 42,
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L49　無法靜態確認 actor 的值

```ts
createActor(machine).start()
```

- L14　無法靜態確認 data 的值

```ts
{
    parentList: [{ type: "ROOT" as const }],
    childArchiveIdList: [randomUUID()],
}
```

<!-- sourceHash 58e541d2c077b23c02599f3aac228c73d89d7594c3458e4e510437144e83e879 -->

<a id="case-90aac8144f63804b382d4e0e485ac65c2dd2e27119cbfd7cfc63af9da277d315"></a>

## stream payload preserves 64-bit source ids and enforces result versions and failure envelopes

待分析 · backend/test/unit/workflow.spec.ts#L66 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "id",
    "line": 67,
    "value": "9007199254740993"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L14

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L78
expect(WorkflowResultSchema.parse(decoded.payload)).toEqual({
        ...event,
        source: { ...event.source, outboxId: 9007199254740993n },
    })
// L82
expect(
        WorkflowResultSchema.safeParse({ ...event, version: "0.1.0" }).success,
    ).toBe(false)
// L86
expect(GraphOperationResultSchema.safeParse(graph).success).toBe(false)
// L87
expect(
        GraphOperationResultSchema.parse({
            ...graph,
            error: { code: "E", message: "failure" },
        }).intentOutboxId,
    ).toBe(9007199254740993n)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L68　無法靜態確認 base 的值

```ts
{ version: "1.0.0", workflowId: randomUUID() }
```

- L69　無法靜態確認 event 的值

```ts
{
        ...base,
        source: { operation: "ARCHIVE_ATTACH", outboxId: id },
        result: { status: "SUCCESS", data },
    }
```

- L74　無法靜態確認 decoded 的值

```ts
decodeStreamMessage([
        "1-0",
        ["payload", JSON.stringify(event)],
    ])
```

- L85　無法靜態確認 graph 的值

```ts
{ ...base, intentOutboxId: id, status: "FAILURE" }
```

- L14　無法靜態確認 data 的值

```ts
{
    parentList: [{ type: "ROOT" as const }],
    childArchiveIdList: [randomUUID()],
}
```

<!-- sourceHash bcd258cf7d81ed9de8a71889aac78d3d9616336042e855fff3ddf85c646532f9 -->

<a id="case-f736a51e5482b0af586b96e77c3e5a587b89ba7a24cf51f8b375760ded49aef6"></a>

## malformed wire message %# includes its stream id

待分析 · backend/test/unit/workflow.spec.ts#L94 列 1 · each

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
// L101
expect(() => decodeStreamMessage(["3-0", fieldList])).toThrow("3-0")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L95　無法靜態確認 參數表 的值

```ts
[
        ["data", "{}"],
        ["payload", "{"],
        ["payload", "{}", "unexpected", "1"],
    ].map((fieldList) => ({ fieldList }))
```
