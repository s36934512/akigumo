# backend/test/unit/ontology-resolver.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 4

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import neo4j from "neo4j-driver";
import { expect, test, vi } from "vitest";
import {
    getNeighborsStructure,
    getRootStructure,
} from "#app/modules/ontology/ontology-resolver/core/service.js"; // backend/src/modules/ontology/ontology-resolver/core/service.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 43aeb0602d22b4fb9f87e5ebbd652e5f3cb90ee763ff41c73aa1aaf60b268413 -->

<a id="case-d71a64cdfb08627828d8d63ccd8174012801f77b57aba91679e945bf4ab4b1ba"></a>

## requests one extra neighbor using a Neo4j integer

待分析 · backend/test/unit/ontology-resolver.spec.ts#L15 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

```ts
// L16
executeQuery.mockResolvedValueOnce({ records: [] })
// L10
vi.mock("#app/infrastructure/database/neo4j.js", () => ({
    driver: { executeQuery },
}))
// L13
vi.mock("#app/infrastructure/database/prisma.js", () => ({ prisma: {} }))
// L9
vi.hoisted(() => vi.fn())
// L9
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L24
expect(result).toEqual({
        nodeIdList: ["concept"],
        statementList: [],
        pagination: { hasNextPage: false, nextCursor: null },
    })
// L29
expect(executeQuery.mock.lastCall?.[1].limitPlusOne).toStrictEqual(neo4j.int(31))
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L17　無法靜態確認 result 的值

```ts
await getNeighborsStructure({
        operation: "NEIGHBORS",
        conceptId: "concept",
        limit: 30,
        showDeleted: false,
    })
```

- L9　無法靜態確認 executeQuery 的值

```ts
vi.hoisted(() => vi.fn())
```

<!-- sourceHash 2567de09710c6ebc4bb4092f502bc4f77f4e15793cc6a777e24f31ebc27ce44f -->

<a id="case-9bd6c458784bc75fd31e11d8c25cece860c532604c254327044107e9c714188f"></a>

## uses Neo4j integers for both root category offsets and limits

待分析 · backend/test/unit/ontology-resolver.spec.ts#L32 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

```ts
// L33
executeQuery.mockImplementation(async (_, params) => ({
        records: "skip" in params ? [] : [{ get: () => neo4j.int(0) }],
    }))
// L10
vi.mock("#app/infrastructure/database/neo4j.js", () => ({
    driver: { executeQuery },
}))
// L13
vi.mock("#app/infrastructure/database/prisma.js", () => ({ prisma: {} }))
// L9
vi.hoisted(() => vi.fn())
// L9
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L47
expect(executeQuery).toHaveBeenCalledWith(
            expect.any(String),
            expect.objectContaining({
                skip: neo4j.int(skip),
                pageSize: neo4j.int(pageSize),
            }),
            expect.anything(),
        )
// L56
expect(result.keyOnly.pagination.pageSize).toBe(20)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L36　無法靜態確認 result 的值

```ts
await getRootStructure({
        operation: "ROOT",
        isolated: { page: 1, pageSize: 10 },
        keyOnly: { page: 3, pageSize: 20 },
        showDeleted: false,
    })
```

- L9　無法靜態確認 executeQuery 的值

```ts
vi.hoisted(() => vi.fn())
```
