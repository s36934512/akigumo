# backend/test/unit/archive-contract.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　7 / 0 / 7 / 0 / 18

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { RequestSchema as attach } from "#app/modules/archive/archive-attach/api/schema.js"; // backend/src/modules/archive/archive-attach/api/schema.ts
import { RequestBatchSchema as detail } from "#app/modules/archive/archive-by-id/api/schema.js"; // backend/src/modules/archive/archive-by-id/api/schema.ts
import { RequestSchema as create } from "#app/modules/archive/archive-create/api/schema.js"; // backend/src/modules/archive/archive-create/api/schema.ts
import { RequestSchema as remove } from "#app/modules/archive/archive-delete/api/schema.js"; // backend/src/modules/archive/archive-delete/api/schema.ts
import { ListArchiveQuerySchema } from "#app/modules/archive/archive-query/contracts/query/list-archive.js"; // backend/src/modules/archive/archive-query/contracts/query/list-archive.ts
import { createArchiveQueryHash } from "#app/modules/archive/archive-query/query/list-archive/cursor.js"; // backend/src/modules/archive/archive-query/query/list-archive/cursor.ts
import { createArchiveQueryRevision } from "#app/modules/archive/archive-query/query/list-archive/revision.js"; // backend/src/modules/archive/archive-query/query/list-archive/revision.ts
import { RequestSchema as reorder } from "#app/modules/archive/archive-reorder/api/schema.js"; // backend/src/modules/archive/archive-reorder/api/schema.ts
import { RequestSchema as restore } from "#app/modules/archive/archive-restore/api/schema.js"; // backend/src/modules/archive/archive-restore/api/schema.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash d43dbe975660b0949d3233ecc20ab4b42e69f0f8ad0d82765304d53ea39d5b0c -->

<a id="case-7c98578547080c45bcea18658cc8bad3923dab632d9d721b64bfda714eed9138"></a>

## creation defaults to implicit root and supports distinct explicit parents

待分析 · backend/test/unit/archive-contract.spec.ts#L18 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "input",
    "line": 17,
    "value": {
      "type": "SERIES",
      "name": "  秋雲  "
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L17、L15、L14

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L19
expect(create.parse(input)).toEqual({
        type: "SERIES",
        name: "秋雲",
        parentList: [],
    })
// L25
expect(create.parse({ ...input, parentList }).parentList).toEqual(
        parentList,
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L24　無法靜態確認 parentList 的值

```ts
[parent, { ...parent, archiveId: randomUUID() }]
```

- L15　無法靜態確認 parent 的值

```ts
{ type: "ARCHIVE", archiveId: id }
```

- L14　無法靜態確認 id 的值

```ts
randomUUID()
```

<!-- sourceHash 509e31baf16458bcf78d17ad28bc855b1586e172420d597964c06ccbf59e3560 -->

<a id="case-908bc42ee93109ee683111bb7147038e637a9999068873c6283a0ff76c6adac9"></a>

## rejects invalid creation %j

待分析 · backend/test/unit/archive-contract.spec.ts#L29 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "root",
    "line": 16,
    "value": {
      "type": "ROOT"
    }
  },
  {
    "name": "input",
    "line": 17,
    "value": {
      "type": "SERIES",
      "name": "  秋雲  "
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L15、L16、L17、L14

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L36
expect(create.safeParse({ ...input, ...change }).success).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L29　無法靜態確認 參數表 的值

```ts
[
    { type: "FILE_CONTAINER" },
    { name: "  " },
    { parentList: [parent, parent] },
    { parentList: [root, parent] },
    { parentList: [{ type: "ARCHIVE" }] },
]
```

- L15　無法靜態確認 parent 的值

```ts
{ type: "ARCHIVE", archiveId: id }
```

- L14　無法靜態確認 id 的值

```ts
randomUUID()
```

<!-- sourceHash 4b10c02d4802a2f895ac2b5648ccc2be7f6b974ef10052dee352f5e31965c209 -->

<a id="case-5c455f4af44f6d93f2efbb6716392098d3dc4ed17803c1d453c4c5c5abb92e5b"></a>

## rejects invalid selections $list across placement commands

待分析 · backend/test/unit/archive-contract.spec.ts#L38 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L14、L15

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L41
expect(
            attach.safeParse({ parent, childArchiveIdList: list }).success,
        ).toBe(false)
// L44
expect(remove.safeParse({ parent, archiveIdList: list }).success).toBe(
            false,
        )
// L47
expect(
            reorder.safeParse({ parent, orderedArchiveIdList: list }).success,
        ).toBe(false)
// L50
expect(
            detail.safeParse(list.map((archiveId) => ({ archiveId }))).success,
        ).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L38　無法靜態確認 參數表 的值

```ts
[[], [id, id], ["invalid"]].map((list) => ({ list }))
```

- L14　無法靜態確認 id 的值

```ts
randomUUID()
```

- L15　無法靜態確認 parent 的值

```ts
{ type: "ARCHIVE", archiveId: id }
```

<!-- sourceHash 407bbea4aff658b7dd24e7078d5e42ef455ddc90c5f4ad45e9cc132cb5cee1b2 -->

<a id="case-a75379c7b93908f5e7eb2d0ec402fca562a89637c56246b8ede5a0e21af91883"></a>

## restore requires distinct batches and defaults to no exclusions

待分析 · backend/test/unit/archive-contract.spec.ts#L55 列 1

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
// L57
expect(restore.parse([batch])).toEqual([
        { ...batch, excludedArchiveIdList: [] },
    ])
// L65
expect(restore.safeParse(value).success).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L56　無法靜態確認 batch 的值

```ts
{ deletionId: id }
```

- L14　無法靜態確認 id 的值

```ts
randomUUID()
```

<!-- sourceHash ef55085717fdd59251aa254570fea5b4195e8b078f71fc39f7f857a7b0d458fd -->

<a id="case-00709eb1070e778992ae72e4f777fc4cab1a361fec58873eedc76889dd5a0f67"></a>

## cursor fingerprint binds every filter, projection, scope and page size but ignores type order and token

待分析 · backend/test/unit/archive-contract.spec.ts#L67 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "base",
    "line": 68,
    "value": {
      "type": "LIST_ARCHIVE",
      "scope": {
        "type": "ROOT"
      },
      "archiveType": [
        "WORK",
        "SERIES"
      ]
    }
  },
  {
    "name": "root",
    "line": 16,
    "value": {
      "type": "ROOT"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L16、L14

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L77
expect(hash({ archiveType: ["SERIES", "WORK"], cursor: "token" })).toBe(
        hash({}),
    )
// L88
expect(hash(change)).not.toBe(hash({}))
// L90
expect(() => hash({ pageSize })).toThrow()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L14　無法靜態確認 id 的值

```ts
randomUUID()
```

<!-- sourceHash 61f34319cba58b8fb45d18cf598924a4c7c2f612c7f1f2c1e552ca929b0948a2 -->

<a id="case-98834c2e0f5b09df06027745ec7df4dcdb5a630f94868d9fa28f390303d15c62"></a>

## rejects invalid revision %s

待分析 · backend/test/unit/archive-contract.spec.ts#L92 列 1 · each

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
// L95
expect(() =>
            createArchiveQueryRevision({
                collectionRevision,
                archiveDataRevision: 1,
            }),
        ).toThrow("Invalid revision: collectionRevision")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L92　無法靜態確認 參數表 的值

```ts
[null, -1, 1.2, "-1", "3.0", Number.MAX_SAFE_INTEGER + 1]
```

<!-- sourceHash e1e38997c5a6d53117bef61dcf0671f2378f8be07803045cf61c1b83d9c8b87b -->

<a id="case-2b6392d57ab9a16ef79960cc62d2cbb4aeafe829713e90ed5b535d612e09e64e"></a>

## attach normalizes one legacy parent and rejects ambiguous, duplicate and cyclic inputs

待分析 · backend/test/unit/archive-contract.spec.ts#L104 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "root",
    "line": 16,
    "value": {
      "type": "ROOT"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L15、L16、L14

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L107
expect(AttachInputSchema.parse({ parent, childArchiveIdList })).toEqual({
        parentList: [parent],
        childArchiveIdList,
    })
// L111
expect(
        attach.parse({ parentList: [root, parent], childArchiveIdList }).childArchiveIdList,
    ).toEqual(childArchiveIdList)
// L120
expect(attach.safeParse({ parentList, childArchiveIdList }).success).toBe(false)
// L122
expect(attach.safeParse({ parentList: [root], parent, childArchiveIdList }).success).toBe(
        false,
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L105　無法靜態確認 { AttachInputSchema } 的值

```ts
await import("#app/modules/archive/archive-attach/api/schema.js")
```

- L105　動態匯入未追蹤

```ts
import("#app/modules/archive/archive-attach/api/schema.js")
```

- L106　無法靜態確認 childArchiveIdList 的值

```ts
[randomUUID(), randomUUID()]
```

- L15　無法靜態確認 parent 的值

```ts
{ type: "ARCHIVE", archiveId: id }
```

- L14　無法靜態確認 id 的值

```ts
randomUUID()
```
