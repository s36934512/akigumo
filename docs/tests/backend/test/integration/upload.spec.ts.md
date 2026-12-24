# backend/test/integration/upload.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 9

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { beforeAll, expect, test } from "vitest";
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { TMP_TUS } from "#app/infrastructure/storage/paths.js"; // backend/src/infrastructure/storage/paths.ts
import { handleArchiveIntent } from "#app/modules/archive/archive-upload/api/handler.js"; // backend/src/modules/archive/archive-upload/api/handler.ts
import { ResponseSchema } from "#app/modules/archive/archive-upload/api/schema.js"; // backend/src/modules/archive/archive-upload/api/schema.ts
import { startPlanMaintenance } from "#app/modules/archive/archive-upload/core/plan/service.js"; // backend/src/modules/archive/archive-upload/core/plan/service.ts
import {
    bindTransfer,
    encodePlan,
    loadPlan,
} from "#app/modules/archive/archive-upload/core/plan/store.js"; // backend/src/modules/archive/archive-upload/core/plan/store.ts
import { root } from "../support/archive.js"; // backend/test/support/archive.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

```ts
// L19
beforeAll(async () => {
    await mkdir(TMP_TUS, { recursive: true });
})
```

<!-- sourceHash dbba42c7a37e278ae1d36b42cc0c2cc2d140278b9b0d5b4dc9f09b9ab15b1668 -->

<a id="case-fac7f881bc463a108a7a7a29eb6a112f2503db3ac4b284d4522572978f2a56bf"></a>

## upload intent reserves only a plan and no permanent data

待分析 · backend/test/integration/upload.spec.ts#L29 列 1

靜態擷取（static）　適用 hooks L19

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L22

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L34
expect(response.status).toBe(200)
// L36
expect(await prisma.file.count()).toBe(0)
// L37
expect(await prisma.archive.count()).toBe(0)
// L38
expect(await prisma.workflowState.findMany()).toMatchObject([
        {
            id: workflowId,
            status: "PREPARING",
            data: { uploadList: [{ token: id, done: false }] },
        },
    ])
// L45
expect(await prisma.outbox.count()).toBe(0)
// L46
expect(await prisma.searchSyncOutbox.count()).toBe(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L30　無法靜態確認 id 的值

```ts
randomUUID()
```

- L31　無法靜態確認 response 的值

```ts
await upload([
        { id, name: "zero.png", size: 0, metadata: { rank: 1 } },
    ])
```

- L35　無法靜態確認 { workflowId } 的值

```ts
ResponseSchema.parse(await response.json())
```

<!-- sourceHash 6d9b2a6a6578d89abee48c50fda70c97ffc6276f238f485ed29ecd8af9d8eaef -->

<a id="case-e769116b0be075e9adaa0c5db57d803938a2e27943028ca04ffc77aa779a49f4"></a>

## negative file size is rejected before reserving storage

待分析 · backend/test/integration/upload.spec.ts#L48 列 1

靜態擷取（static）　適用 hooks L19

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L22

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L49
expect(
        (await upload([{ id: randomUUID(), name: "bad", size: -1 }])).status,
    ).toBe(400)
// L52
expect(await prisma.file.count()).toBe(0)
// L53
expect(await prisma.workflowState.count()).toBe(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告

<!-- sourceHash 3861d40d4af5decd9923d706b50db2902a942bf601209d10b41521d3fb9cd8ba -->

<a id="case-4e79193a7254cb5a66d512ec3c495542c42e7e5d960d0ea3d0f7840477f67eed"></a>

## startup reclaims expired incomplete uploads but leaves executing plans intact

待分析 · backend/test/integration/upload.spec.ts#L56 列 1

靜態擷取（static）　適用 hooks L19

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "fileList",
    "line": 57,
    "value": []
  },
  {
    "name": "[expired, executing]",
    "line": 79,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L22

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L80
expect((await loadPlan(expired.planId)).status).toBe("EXPIRED")
// L81
expect(existsSync(expired.file)).toBe(false)
// L82
expect(existsSync(expired.file + ".json")).toBe(false)
// L83
expect((await loadPlan(executing.planId)).status).toBe("EXECUTING")
// L84
expect(existsSync(executing.file)).toBe(true)
// L85
expect(existsSync(executing.file + ".json")).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L59　無法靜態確認 token 的值

```ts
randomUUID()
```

- L60　無法靜態確認 { planId } 的值

```ts
ResponseSchema.parse(
            await (
                await upload([{ id: token, name: "partial.txt", size: 100 }])
            ).json(),
        )
```

- L65　無法靜態確認 uploadId 的值

```ts
randomUUID()
```

- L67　無法靜態確認 file 的值

```ts
path.join(TMP_TUS, uploadId)
```

- L70　無法靜態確認 row 的值

```ts
await loadPlan(planId)
```

- L77　無法靜態確認 stop 的值

```ts
startPlanMaintenance()
```
