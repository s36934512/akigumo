# backend/test/unit/archive-parents.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　4 / 0 / 4 / 0 / 7

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { beforeEach, expect, test, vi } from "vitest";
import { handleArchiveParents } from "#app/modules/archive/archive-parents/api/handler.js"; // backend/src/modules/archive/archive-parents/api/handler.ts
import type { ArchiveParent } from "#app/modules/archive/schema/index.js"; // backend/src/modules/archive/schema/index.ts
```

### 共用前置與清理

```ts
// L38
beforeEach(() => {
    vi.resetAllMocks();
})
```

<!-- sourceHash b2bc25875a370330d287aa333208fdb5d19b0786c74f6aeaf10dcb6501e77a17 -->

<a id="case-2039a374b636c3057ed64d30a94940e7ad20f4bd886a5af73e19a3b0365361b8"></a>

## rejects an invalid archive ID before querying the graph

待分析 · backend/test/unit/archive-parents.spec.ts#L42 列 1

靜態擷取（static）　適用 hooks L38

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archiveId",
    "line": 17,
    "value": "10000000-0000-4000-8000-000000000001"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L22、L6、L17

### Mock 設定

```ts
// L10
vi.mock("#app/infrastructure/database/neo4j.js", () => ({
    driver: { executeQuery },
}))
// L13
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: { archive: { findMany } },
}))
// L39
vi.resetAllMocks()
// L6
vi.hoisted(() => ({
    executeQuery: vi.fn(),
    findMany: vi.fn(),
}))
// L7
vi.fn()
// L8
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L43
expect((await requestParents("invalid")).status).toBe(400)
// L44
expect(executeQuery).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L6　無法靜態確認 { executeQuery, findMany } 的值

```ts
vi.hoisted(() => ({
    executeQuery: vi.fn(),
    findMany: vi.fn(),
}))
```

<!-- sourceHash 07171d9660253318396d93d80e91dae2cf056d60370f457f9d5e3ab12f430188 -->

<a id="case-703f1245f4c297883118a8c604f01bfdceae25b1443b5cc4fe794c9b3ea0d40b"></a>

## returns empty and ROOT-only memberships without requesting archive data

待分析 · backend/test/unit/archive-parents.spec.ts#L47 列 1

靜態擷取（static）　適用 hooks L38

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "root",
    "line": 20,
    "value": {
      "type": "ROOT"
    }
  },
  {
    "name": "archiveId",
    "line": 17,
    "value": "10000000-0000-4000-8000-000000000001"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L20、L30、L22、L6、L17

### Mock 設定

```ts
// L10
vi.mock("#app/infrastructure/database/neo4j.js", () => ({
    driver: { executeQuery },
}))
// L13
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: { archive: { findMany } },
}))
// L39
vi.resetAllMocks()
// L31
executeQuery.mockResolvedValue({
        records: parentList.map((parent) => ({
            get: (field: string) => (field === "parent" ? parent : undefined),
        })),
    })
// L6
vi.hoisted(() => ({
    executeQuery: vi.fn(),
    findMany: vi.fn(),
}))
// L7
vi.fn()
// L8
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L51
expect(response.status).toBe(200)
// L52
expect(await response.json()).toEqual({ parentList })
// L54
expect(findMany).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L50　無法靜態確認 response 的值

```ts
await requestParents()
```

- L6　無法靜態確認 { executeQuery, findMany } 的值

```ts
vi.hoisted(() => ({
    executeQuery: vi.fn(),
    findMany: vi.fn(),
}))
```

<!-- sourceHash 60a681804226f21cca1c5503efde7c08a4b0bec2dfd7f8d5962c126a7fe9744c -->

<a id="case-074de4d05a73bf433568a48eabea31b9c1c59d5bd0ba8bde18ee39b8f62a8f8c"></a>

## hydrates all Archive parents in one read and keeps ROOT first

待分析 · backend/test/unit/archive-parents.spec.ts#L57 列 1

靜態擷取（static）　適用 hooks L38

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "secondId",
    "line": 19,
    "value": "30000000-0000-4000-8000-000000000003"
  },
  {
    "name": "root",
    "line": 20,
    "value": {
      "type": "ROOT"
    }
  },
  {
    "name": "firstId",
    "line": 18,
    "value": "20000000-0000-4000-8000-000000000002"
  },
  {
    "name": "archiveId",
    "line": 17,
    "value": "10000000-0000-4000-8000-000000000001"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L30、L19、L20、L18、L6、L22、L17

### Mock 設定

```ts
// L63
findMany.mockResolvedValue([
        { id: firstId, name: "A", type: "SERIES" },
        { id: secondId, name: "B", type: "COLLECTION" },
    ])
// L10
vi.mock("#app/infrastructure/database/neo4j.js", () => ({
    driver: { executeQuery },
}))
// L13
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: { archive: { findMany } },
}))
// L39
vi.resetAllMocks()
// L31
executeQuery.mockResolvedValue({
        records: parentList.map((parent) => ({
            get: (field: string) => (field === "parent" ? parent : undefined),
        })),
    })
// L6
vi.hoisted(() => ({
    executeQuery: vi.fn(),
    findMany: vi.fn(),
}))
// L7
vi.fn()
// L8
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L69
expect(response.status).toBe(200)
// L70
expect(executeQuery).toHaveBeenCalledExactlyOnceWith(
        expect.any(String),
        { archiveId },
        { database: "neo4j" },
    )
// L75
expect(findMany).toHaveBeenCalledExactlyOnceWith({
        where: { id: { in: [secondId, firstId] } },
        select: { id: true, name: true, type: true },
        orderBy: [{ name: "asc" }, { id: "asc" }],
    })
// L80
expect(await response.json()).toEqual({
        parentList: [
            root,
            {
                type: "ARCHIVE",
                archiveId: firstId,
                name: "A",
                archiveType: "SERIES",
            },
            {
                type: "ARCHIVE",
                archiveId: secondId,
                name: "B",
                archiveType: "COLLECTION",
            },
        ],
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L68　無法靜態確認 response 的值

```ts
await requestParents()
```

- L6　無法靜態確認 { executeQuery, findMany } 的值

```ts
vi.hoisted(() => ({
    executeQuery: vi.fn(),
    findMany: vi.fn(),
}))
```

<!-- sourceHash 91af271d2142a33133012fddc9407674e16cc2c290e541a7fe7578ae9ac7571d -->

<a id="case-2bfbfb1f27775b488097cc58841cd864ff6ef16d6cf55dd514de9d18139e9e6d"></a>

## reports a stale projection instead of returning a partial list

待分析 · backend/test/unit/archive-parents.spec.ts#L99 列 1

靜態擷取（static）　適用 hooks L38

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "root",
    "line": 20,
    "value": {
      "type": "ROOT"
    }
  },
  {
    "name": "firstId",
    "line": 18,
    "value": "20000000-0000-4000-8000-000000000002"
  },
  {
    "name": "archiveId",
    "line": 17,
    "value": "10000000-0000-4000-8000-000000000001"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L30、L20、L18、L6、L22、L17

### Mock 設定

```ts
// L101
findMany.mockResolvedValue([])
// L10
vi.mock("#app/infrastructure/database/neo4j.js", () => ({
    driver: { executeQuery },
}))
// L13
vi.mock("#app/infrastructure/database/prisma.js", () => ({
    prisma: { archive: { findMany } },
}))
// L39
vi.resetAllMocks()
// L31
executeQuery.mockResolvedValue({
        records: parentList.map((parent) => ({
            get: (field: string) => (field === "parent" ? parent : undefined),
        })),
    })
// L6
vi.hoisted(() => ({
    executeQuery: vi.fn(),
    findMany: vi.fn(),
}))
// L7
vi.fn()
// L8
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L103
expect(response.status).toBe(503)
// L104
expect(await response.text()).toBe("ARCHIVE_PROJECTION_STALE")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L102　無法靜態確認 response 的值

```ts
await requestParents()
```

- L6　無法靜態確認 { executeQuery, findMany } 的值

```ts
vi.hoisted(() => ({
    executeQuery: vi.fn(),
    findMany: vi.fn(),
}))
```
