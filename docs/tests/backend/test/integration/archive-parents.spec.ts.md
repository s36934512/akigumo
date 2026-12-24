# backend/test/integration/archive-parents.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 10

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { getArchiveParentsCypher } from "#app/modules/archive/archive-parents/core/cypher.js"; // backend/src/modules/archive/archive-parents/core/cypher.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash d4cc92cc88cc576b67322e685349fd87290467750bb95d164e77a8bc29220575 -->

<a id="case-f5b3d787807f65f3abe475a41bc9dbf4afe18e3f3634d8c647f51becf4d46f34"></a>

## reads only active direct parents in a rolled-back Neo4j transaction

待分析 · backend/test/integration/archive-parents.spec.ts#L8 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "root",
    "line": 21,
    "value": {
      "type": "ROOT"
    }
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
// L29
assert.equal(parentList.length, expectedList.length)
// L30
assert.deepEqual(new Set(parentList), new Set(expectedList))
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L11　無法靜態確認 session 的值

```ts
driver.session({ database: "neo4j" })
```

- L12　無法靜態確認 tx 的值

```ts
session.beginTransaction()
```

- L18　無法靜態確認 archiveId 的值

```ts
randomUUID()
```

- L19　無法靜態確認 firstId 的值

```ts
randomUUID()
```

- L20　無法靜態確認 secondId 的值

```ts
randomUUID()
```

- L22　無法靜態確認 first 的值

```ts
{ type: "ARCHIVE", archiveId: firstId }
```

- L23　無法靜態確認 second 的值

```ts
{ type: "ARCHIVE", archiveId: secondId }
```

- L24　無法靜態確認 parameterMap 的值

```ts
{ archiveId, firstId, secondId }
```

- L27　無法靜態確認 result 的值

```ts
await tx.run(getArchiveParentsCypher, { archiveId })
```

- L28　無法靜態確認 parentList 的值

```ts
result.records.map((record) => record.get("parent"))
```
