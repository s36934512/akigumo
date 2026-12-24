# backend/test/unit/equivalence.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 3

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { createActor } from "xstate";
import { conceptEquivalenceTask } from "#app/modules/graph/graph-sync/task/concept-equivalence.js"; // backend/src/modules/graph/graph-sync/task/concept-equivalence.ts
import { machine } from "#app/modules/ontology/ontology-equivalence/machine/machine.js"; // backend/src/modules/ontology/ontology-equivalence/machine/machine.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 50d1bb90739bdf172b556468dde26944410e1fbe20f764b43ce9b69d76445362 -->

<a id="case-c2c1928388f9a42cd35fba167d22c22276e555d9f5ba6bc0230dc9a472c0de8c"></a>

## queues a single graph operation for %s

待分析 · backend/test/unit/equivalence.spec.ts#L7 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 7,
    "value": [
      "add",
      "remove"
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
// L20
expect(actor.getSnapshot().context.nextIntent).toMatchObject({
            payload: {
                taskName: "concept-equivalence",
                payload: data,
            },
        })
// L26
expect(await conceptEquivalenceTask.execute(data)).toMatchObject({
            taskType: "CONCEPT_EQUIVALENCE",
            payload: data,
        })
// L35
expect(actor.getSnapshot().value).toBe("SUCCESS")
// L36
expect(
            conceptEquivalenceTask.execute({
                action,
                itemList: [{ sourceId, targetId: sourceId }],
            }),
        ).rejects.toThrow()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L10　無法靜態確認 sourceId 的值

```ts
randomUUID()
```

- L11　無法靜態確認 data 的值

```ts
{
            action,
            itemList: [
                { sourceId, targetId: randomUUID() },
                { sourceId, targetId: randomUUID() },
            ],
        }
```

- L18　無法靜態確認 actor 的值

```ts
createActor(machine).start()
```
