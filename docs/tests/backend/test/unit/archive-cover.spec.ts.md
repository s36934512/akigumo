# backend/test/unit/archive-cover.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 4

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { expect, test } from "vitest";
import { resolveCoverGroup } from "#app/modules/archive/archive-cover/core/service.js"; // backend/src/modules/archive/archive-cover/core/service.ts
import { archiveCoverTask } from "#app/modules/graph/graph-sync/task/archive-cover.js"; // backend/src/modules/graph/graph-sync/task/archive-cover.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 86b784aec99ce5986d4c75c31d3c7f258717d13e3f80a0f583b03112bf6c5ebe -->

<a id="case-a557b615ee4b870f47ae9ac7d25b6ed5725d577c97c6abb339582c8ca4250100"></a>

## uses the first valid child group in placement order, ignoring cycles and unreachable custom targets

待分析 · backend/test/unit/archive-cover.spec.ts#L23 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L6、L16

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L45
expect(getFileList()).toEqual(["c-display", "b-source"])
// L46
expect(resolve().candidateList?.map((item) => item.containerId)).toEqual([
        "b",
        "c",
        "a",
    ])
// L52
expect(getFileList()).toEqual(["a-display", "b-source"])
// L54
expect(getFileList()).toEqual(["b-source"])
// L56
expect(getFileList()).toEqual(["c-display"])
// L58
expect(getFileList()).toEqual([])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L24　無法靜態確認 root 的值

```ts
node("root", ["empty", "child", "a"])
```

- L25　無法靜態確認 child 的值

```ts
node("child", ["root", "b", "c"], ["c", "b"])
```

- L26　無法靜態確認 nodeMap 的值

```ts
new Map(
        [
            root,
            child,
            node("empty", []),
            image("a"),
            image("b"),
            image("c"),
            image("removed"),
        ].map((item) => [item.id, item]),
    )
```

- L37　無法靜態確認 validSet 的值

```ts
new Set([
        "a-display",
        "b-source",
        "c-display",
        "removed-display",
    ])
```

<!-- sourceHash 314d3fe17f24f1b7acc193920d2b7bf6cb42c0b9a8216f134df0af9d47dd1f5e -->

<a id="case-a60f1e8959a781ff628482489f238d5e02c88bac0f891fc7b5f698fdefcf09ac"></a>

## validates graph intents without changing cover order

待分析 · backend/test/unit/archive-cover.spec.ts#L60 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archiveId",
    "line": 61,
    "value": "10000000-0000-4000-8000-000000000000"
  },
  {
    "name": "a",
    "line": 62,
    "value": "20000000-0000-4000-8000-000000000000"
  },
  {
    "name": "b",
    "line": 63,
    "value": "30000000-0000-4000-8000-000000000000"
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
// L66
expect(submit([a, a])).rejects.toThrow()
// L67
expect(submit([b, a])).resolves.toMatchObject({
        taskType: "ARCHIVE_COVER",
        payload: { archiveId, orderedContainerIdList: [b, a] },
    })
// L71
expect(submit([])).resolves.toMatchObject({
        payload: { orderedContainerIdList: [] },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告
