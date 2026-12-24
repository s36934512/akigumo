# backend/test/unit/archive-cover-api.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 2

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { expect, test, vi } from "vitest";
import { createActor } from "xstate";
import { handleArchiveCover } from "#app/modules/archive/archive-cover/api/handler.js"; // backend/src/modules/archive/archive-cover/api/handler.ts
import { getArchiveCover } from "#app/modules/archive/archive-cover/core/service.js"; // backend/src/modules/archive/archive-cover/core/service.ts
import {
    machine,
    WORKFLOW_TYPE,
} from "#app/modules/archive/archive-cover/machine/machine.js"; // backend/src/modules/archive/archive-cover/machine/machine.ts
import { publishWorkflow } from "#app/workflow/index.js"; // backend/src/workflow/index.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 6e2560ea93e59dea0becf83d9b6e9b162b6a6873275fe05ef478a12d511b860b -->

<a id="case-47121ece1e543223dd1f3200b89598f602462f16c511348a109a0d1aacdadeca"></a>

## rejects unrelated containers and queues the validated list as one graph intent

待分析 · backend/test/unit/archive-cover-api.spec.ts#L23 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archiveId",
    "line": 24,
    "value": "10000000-0000-4000-8000-000000000000"
  },
  {
    "name": "containerId",
    "line": 25,
    "value": "20000000-0000-4000-8000-000000000000"
  },
  {
    "name": "fileId",
    "line": 26,
    "value": "30000000-0000-4000-8000-000000000000"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L27
vi.mocked(getArchiveCover).mockResolvedValue({
        custom: false,
        coverList: [],
        candidateList: [{ containerId, fileId, name: "A" }],
    })
// L32
vi.mocked(publishWorkflow).mockResolvedValue(archiveId)
// L12
vi.mock("#app/workflow/index.js", () => ({ publishWorkflow: vi.fn() }))
// L12
vi.fn()
// L13
vi.mock("#app/modules/archive/archive-cover/core/service.js", () => ({
    getArchiveCover: vi.fn(),
}))
// L14
vi.fn()
// L16
vi.mock("#app/modules/graph/graph-sync/index.js", async () => {
    const { createSyncIntentOutbox } = await vi.importActual<
        typeof import("#app/modules/graph/graph-sync/index.js")
    >("#app/modules/graph/graph-sync/index.js");
    return { createSyncIntentOutbox };
})
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L40
expect((await update([fileId])).status).toBe(400)
// L41
expect((await update([containerId, containerId])).status).toBe(400)
// L42
expect(publishWorkflow).not.toHaveBeenCalled()
// L43
expect((await update([containerId])).status).toBe(202)
// L44
expect(publishWorkflow).toHaveBeenCalledExactlyOnceWith({
        workflowType: WORKFLOW_TYPE,
        operation: "GRAPH_INTENT_CREATED",
        payload: {
            taskName: "archive-cover",
            payload: { archiveId, orderedContainerIdList: [containerId] },
        },
    })
// L54
expect(actor.getSnapshot().value).toBe("SYNCING_GRAPH")
// L56
expect(actor.getSnapshot().value).toBe("SUCCESS")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L52　無法靜態確認 actor 的值

```ts
createActor(machine).start()
```

- L17　無法靜態確認 { createSyncIntentOutbox } 的值

```ts
await vi.importActual<
        typeof import("#app/modules/graph/graph-sync/index.js")
    >("#app/modules/graph/graph-sync/index.js")
```
