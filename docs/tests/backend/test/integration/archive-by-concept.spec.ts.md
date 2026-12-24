# backend/test/integration/archive-by-concept.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 7

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { query } from "#app/modules/archive/archive-by-concept/core/cypher.js"; // backend/src/modules/archive/archive-by-concept/core/cypher.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 0cbd75795b7be07a856f9d02cc571bc4f8a4035dd80863d1fd0623adbbd1b8ff -->

<a id="case-0945349396ea0c7431d842a830b14727e358bd6da9758ebc5d445df88cb7c2fe"></a>

## lists distinct concept references from root and nested archives

待分析 · backend/test/integration/archive-by-concept.spec.ts#L8 列 1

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
// L34
assert.deepEqual(
        await listReferenceIds(conceptId, false),
        activeIdList.sort(),
    )
// L38
assert.deepEqual(
        await listReferenceIds(conceptId, true),
        [...activeIdList, deletedId].sort(),
    )
// L42
assert.deepEqual(await listReferenceIds(randomUUID(), false), [])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L9　無法靜態確認 conceptId 的值

```ts
randomUUID()
```

- L10　無法靜態確認 directId 的值

```ts
randomUUID()
```

- L11　無法靜態確認 keyId 的值

```ts
randomUUID()
```

- L12　無法靜態確認 valueId 的值

```ts
randomUUID()
```

- L13　無法靜態確認 deletedId 的值

```ts
randomUUID()
```

- L26　無法靜態確認 result 的值

```ts
await driver.executeQuery(query, {
            conceptIdList: [id],
            showDeleted,
        })
```

- L33　無法靜態確認 activeIdList 的值

```ts
[directId, keyId, valueId]
```
