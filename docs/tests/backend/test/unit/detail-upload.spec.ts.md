# backend/test/unit/detail-upload.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　4 / 0 / 4 / 0 / 16

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test, vi } from "vitest";
import { createActor } from "xstate";
import { machine as integration } from "#app/modules/archive/archive-integration/machine/machine.js"; // backend/src/modules/archive/archive-integration/machine/machine.ts
import { RequestSchema } from "#app/modules/archive/archive-upload/api/schema.js"; // backend/src/modules/archive/archive-upload/api/schema.ts
import { machine as upload } from "#app/modules/archive/archive-upload/machine/machine.js"; // backend/src/modules/archive/archive-upload/machine/machine.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 5a93f79b3b7ec2cc1189e31fb70cd4b0c660e8adbd66e4512c16a91100ca9581 -->

<a id="case-f70c21456be922852b2cb3daf7f59ac73a7139d056b2a3f8eb5b97ff47fe8d97"></a>

## rejects ambiguous, duplicate and incompatible extraction requests

待分析 · backend/test/unit/detail-upload.spec.ts#L14 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L11、L13、L12

### Mock 設定

```ts
// L8
vi.mock("#app/infrastructure/sse/index.js", () => ({
    sseEventPublisher: { publish: vi.fn() },
}))
// L9
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L26
expect(RequestSchema.safeParse(input).success).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L15　無法靜態確認 batch 的值

```ts
{ parent, operation: "APPEND_FILES", fileList }
```

- L11　無法靜態確認 parent 的值

```ts
{ type: "ARCHIVE", archiveId: randomUUID() } as const
```

- L13　無法靜態確認 fileList 的值

```ts
[{ id: fileId, name: "test.zip", size: 32 }]
```

- L12　無法靜態確認 fileId 的值

```ts
randomUUID()
```

<!-- sourceHash 6a0b8e61ad26d3131b120ee062115335340148d287d3a7b2581f610fb155c9f7 -->

<a id="case-948ccb12c481e711af0848de2fcb561eeb551066dd6ac62f21677ee20cb17b9e"></a>

## failed transfer creates no graph command

待分析 · backend/test/unit/detail-upload.spec.ts#L28 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L11、L12

### Mock 設定

```ts
// L8
vi.mock("#app/infrastructure/sse/index.js", () => ({
    sseEventPublisher: { publish: vi.fn() },
}))
// L9
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L38
expect(actor.getSnapshot().context.nextIntent).toBeNull()
// L43
expect(actor.getSnapshot().value).toBe("FAILED")
// L44
expect(actor.getSnapshot().context.nextIntent).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L29　無法靜態確認 actor 的值

```ts
createActor(upload).start()
```

- L11　無法靜態確認 parent 的值

```ts
{ type: "ARCHIVE", archiveId: randomUUID() } as const
```

- L12　無法靜態確認 fileId 的值

```ts
randomUUID()
```

<!-- sourceHash b62bf59e06aaa72da9af1a9f786cebd85e0335c81bb3b25b9055982d950d9807 -->

<a id="case-b8939311bb8383641be16a6ab2cd2d6d536f05e05040be8963e1f2fbbfba3823"></a>

## extract targets the original work and nested archives stop at depth zero

待分析 · backend/test/unit/detail-upload.spec.ts#L46 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L11、L12

### Mock 設定

```ts
// L8
vi.mock("#app/infrastructure/sse/index.js", () => ({
    sseEventPublisher: { publish: vi.fn() },
}))
// L9
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L62
expect(actor.getSnapshot().value).toBe("UNCOMPRESSING")
// L68
expect(actor.getSnapshot().context.nextIntent).toMatchObject({
        payload: {
            taskName: "archive-uncompress",
            payload: { target, derivedFileIdList: [child] },
        },
    })
// L75
expect(actor.getSnapshot().context.nextIntent).toMatchObject({
        payload: { fileIdList: [child], remainingUncompressDepth: 0 },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L47　無法靜態確認 actor 的值

```ts
createActor(integration).start()
```

- L48　無法靜態確認 target 的值

```ts
{
        archiveId: parent.archiveId,
        operation: "APPEND_FILES",
        compression: "EXTRACT",
    } as const
```

- L63　無法靜態確認 child 的值

```ts
randomUUID()
```

- L11　無法靜態確認 parent 的值

```ts
{ type: "ARCHIVE", archiveId: randomUUID() } as const
```

- L12　無法靜態確認 fileId 的值

```ts
randomUUID()
```

<!-- sourceHash 63a701f81974fbdc9063bedc762fdf8e3b7575c5ecc1d140dbc6cafe81fde65f -->

<a id="case-056444efd7dc76497871010205c4f1b21a3c389d80a68c6ec70adc3682e919d1"></a>

## replaying a completion while dispatching does not schedule the same file twice

待分析 · backend/test/unit/detail-upload.spec.ts#L80 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L11、L12

### Mock 設定

```ts
// L8
vi.mock("#app/infrastructure/sse/index.js", () => ({
    sseEventPublisher: { publish: vi.fn() },
}))
// L9
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L97
expect(actor.getSnapshot().context.nextIntent).toMatchObject({
        payload: { fileIdList: [fileId] },
    })
// L102
expect(actor.getSnapshot().context.nextIntent).toBeNull()
// L107
expect(actor.getSnapshot().context.nextIntent).toMatchObject({
        payload: { fileIdList: [second] },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L81　無法靜態確認 actor 的值

```ts
createActor(upload).start()
```

- L82　無法靜態確認 second 的值

```ts
randomUUID()
```

- L11　無法靜態確認 parent 的值

```ts
{ type: "ARCHIVE", archiveId: randomUUID() } as const
```

- L12　無法靜態確認 fileId 的值

```ts
randomUUID()
```
