# backend/test/unit/archive-sort.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 9

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { expect, test } from "vitest";
import {
    ArchiveListSortSchema,
    ListArchiveQuerySchema,
} from "#app/modules/archive/archive-query/contracts/query/list-archive.js"; // backend/src/modules/archive/archive-query/contracts/query/list-archive.ts
import {
    createArchiveQueryHash,
    decodeArchiveCursor,
    encodeArchiveCursor,
} from "#app/modules/archive/archive-query/query/list-archive/cursor.js"; // backend/src/modules/archive/archive-query/query/list-archive/cursor.ts
import { createArchiveSortPlan } from "#app/modules/archive/archive-query/query/list-archive/sort-plan.js"; // backend/src/modules/archive/archive-query/query/list-archive/sort-plan.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash b268e86e364c008419c49c68071bc8c580a243f91e79e07010d5ec9bf92895c6 -->

<a id="case-65ef15579a30cc7a6deb6fa6898a0517006505fcbe48fd6c157c44b20baadb6b"></a>

## defaults to ascending position and rejects duplicate or unsupported sort fields and directions

待分析 · backend/test/unit/archive-sort.spec.ts#L23 列 1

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
// L24
expect(ArchiveListSortSchema.parse(undefined)).toEqual([
        { field: "position", direction: "asc" },
    ])
// L27
expect(
        ArchiveListSortSchema.safeParse([...query.sort, { field: "name", direction: "asc" }])
            .success,
    ).toBe(false)
// L31
expect(ArchiveListSortSchema.safeParse([{ field: "id", direction: "asc" }]).success).toBe(
        false,
    )
// L34
expect(
        ArchiveListSortSchema.safeParse([{ field: "position", direction: "other" }]).success,
    ).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L14　無法靜態確認 query 的值

```ts
ListArchiveQuerySchema.parse({
    type: "LIST_ARCHIVE",
    scope: { type: "ROOT" },
    sort: [
        { field: "name", direction: "desc" },
        { field: "createdAt", direction: "asc" },
    ],
})
```

<!-- sourceHash 1a2cc35d268be0f67851f0b28e534a8ce3ce4ed09c1fe125b2c0946c62950a0a -->

<a id="case-d7d86c357bd3555cf7318db6516925857808ac6bbea65611e45bf30cf98e946a"></a>

## uses the same mixed order and unique id boundary in both directions

待分析 · backend/test/unit/archive-sort.spec.ts#L39 列 1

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
expect(next.orderByClause).toBe("i.name DESC, i.sourceCreatedAt ASC, i.id ASC")
// L43
expect(previous.orderByClause).toBe("i.name ASC, i.sourceCreatedAt DESC, i.id DESC")
// L45
expect(plan.cursorProjectionList).toEqual(["i.name", "i.sourceCreatedAt"])
// L46
expect(plan.cursorPredicate).toContain("i.name = $cursorValue0")
// L47
expect(plan.cursorPredicate).toContain("i.sourceCreatedAt = datetime($cursorValue1)")
// L49
expect(next.cursorPredicate).toContain("i.name < $cursorValue0")
// L50
expect(next.cursorPredicate).toContain("i.sourceCreatedAt > datetime($cursorValue1)")
// L51
expect(next.cursorPredicate).toContain("i.id > $cursorId")
// L52
expect(previous.cursorPredicate).toContain("i.name > $cursorValue0")
// L53
expect(previous.cursorPredicate).toContain("i.sourceCreatedAt < datetime($cursorValue1)")
// L54
expect(previous.cursorPredicate).toContain("i.id < $cursorId")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L40　無法靜態確認 next 的值

```ts
createArchiveSortPlan(query.sort, "NEXT")
```

- L41　無法靜態確認 previous 的值

```ts
createArchiveSortPlan(query.sort, "PREVIOUS")
```

- L14　無法靜態確認 query 的值

```ts
ListArchiveQuerySchema.parse({
    type: "LIST_ARCHIVE",
    scope: { type: "ROOT" },
    sort: [
        { field: "name", direction: "desc" },
        { field: "createdAt", direction: "asc" },
    ],
})
```

<!-- sourceHash 7340363b17c0e53a713564679cba5e84950ff037d64ffcd68d168e0f64cd8841 -->

<a id="case-4c909179192ff5843c162f8c50dec92167b909c9574c9fd32d6a4114f1cf51d2"></a>

## preserves null boundaries and rejects cursors after a field, direction or priority change

待分析 · backend/test/unit/archive-sort.spec.ts#L57 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "position",
    "line": 59,
    "value": {
      "archiveId": "11111111-1111-4111-8111-111111111111",
      "valueList": [
        "same",
        null
      ]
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
// L70
expect(decodeArchiveCursor(cursor, queryHash).position).toEqual(position)
// L78
expect(() => decodeArchiveCursor(cursor, hash)).toThrowError("CURSOR_STALE")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L58　無法靜態確認 queryHash 的值

```ts
createArchiveQueryHash(query)
```

- L63　無法靜態確認 cursor 的值

```ts
encodeArchiveCursor({
        queryHash,
        revision: { collectionRevision: "1", archiveDataRevision: "2" },
        direction: "NEXT",
        position,
        total: 8,
    })
```

- L71　無法靜態確認 [first, second] 的值

```ts
query.sort
```

- L77　無法靜態確認 hash 的值

```ts
createArchiveQueryHash({ ...query, sort })
```

- L14　無法靜態確認 query 的值

```ts
ListArchiveQuerySchema.parse({
    type: "LIST_ARCHIVE",
    scope: { type: "ROOT" },
    sort: [
        { field: "name", direction: "desc" },
        { field: "createdAt", direction: "asc" },
    ],
})
```
