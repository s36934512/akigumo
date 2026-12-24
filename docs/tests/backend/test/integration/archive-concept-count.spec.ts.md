# backend/test/integration/archive-concept-count.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 5

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { ListArchiveQuerySchema } from "#app/modules/archive/archive-query/contracts/query/list-archive.js"; // backend/src/modules/archive/archive-query/contracts/query/list-archive.ts
import { findArchiveStructure } from "#app/modules/archive/archive-query/query/list-archive/graph-repository.js"; // backend/src/modules/archive/archive-query/query/list-archive/graph-repository.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash c37d881592f9eebd80e243aacbb6d54f8423a6583c72fbe2f39b434f517ff301 -->

<a id="case-9b4c4db3ab3a0cc26abe1dcca830553c5ced3fa9be88e685b018067e62f4b63e"></a>

## archive rows include conceptCount only when requested

待分析 · backend/test/integration/archive-concept-count.spec.ts#L9 列 1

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
// L28
assert.equal(defaultPage.archiveList.length, 1)
// L29
assert.equal(
        Object.hasOwn(defaultPage.archiveList[0], "conceptCount"),
        false,
    )
// L38
assert.equal(countPage.archiveList[0].conceptCount, 1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L10　無法靜態確認 parentId 的值

```ts
randomUUID()
```

- L17　無法靜態確認 query 的值

```ts
ListArchiveQuerySchema.parse({
        type: "LIST_ARCHIVE",
        scope: { type: "PARENT", parentId },
    })
```

- L21　無法靜態確認 input 的值

```ts
{
        ...query,
        direction: "NEXT" as const,
        cursorPosition: null,
        includeTotal: true,
    }
```

- L27　無法靜態確認 defaultPage 的值

```ts
await findArchiveStructure(input)
```

- L34　無法靜態確認 countPage 的值

```ts
await findArchiveStructure({
        ...input,
        include: { ...query.include, conceptCount: true },
    })
```
