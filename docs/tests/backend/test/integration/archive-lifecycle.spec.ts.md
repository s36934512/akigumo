# backend/test/integration/archive-lifecycle.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　7 / 0 / 7 / 0 / 29

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { getArchiveCover } from "#app/modules/archive/archive-cover/core/service.js"; // backend/src/modules/archive/archive-cover/core/service.ts
import { createArchive } from "#app/modules/archive/archive-create/core/service.js"; // backend/src/modules/archive/archive-create/core/service.ts
import { validateArchiveChildren } from "#app/modules/archive/archive-delete/core/graph-repository.js"; // backend/src/modules/archive/archive-delete/core/graph-repository.ts
import { createArchiveDeletion } from "#app/modules/archive/archive-delete/core/service.js"; // backend/src/modules/archive/archive-delete/core/service.ts
import { getArchiveOrderList } from "#app/modules/archive/archive-order/core/service.js"; // backend/src/modules/archive/archive-order/core/service.ts
import { ListArchiveQuerySchema } from "#app/modules/archive/archive-query/contracts/query/list-archive.js"; // backend/src/modules/archive/archive-query/contracts/query/list-archive.ts
import { ListArchiveResultSchema } from "#app/modules/archive/archive-query/contracts/response/list-archive.js"; // backend/src/modules/archive/archive-query/contracts/response/list-archive.ts
import { listArchive } from "#app/modules/archive/archive-query/query/list-archive/service.js"; // backend/src/modules/archive/archive-query/query/list-archive/service.ts
import {
    restoreArchiveDeletion,
    updateArchiveDeletion,
} from "#app/modules/archive/archive-restore/core/service.js"; // backend/src/modules/archive/archive-restore/core/service.ts
import {
    getTrashChildren,
    getTrashRootList,
} from "#app/modules/archive/archive-trash/core/service.js"; // backend/src/modules/archive/archive-trash/core/service.ts
import {
    archiveParent,
    root,
    seedArchive,
    seedPlacement,
} from "../support/archive.js"; // backend/test/support/archive.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 20e5ac3b393ac31625059df8f580a58f4db9250187c7783f6d77de014ac1d2e9 -->

<a id="case-fbec2e5cc45460ecd85267a642af3b5e55277ea264b5b394546107a7db8f9046"></a>

## creates %s with initial status %s and one search intent

待分析 · backend/test/integration/archive-lifecycle.spec.ts#L30 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 30,
    "value": [
      [
        "WORK",
        "DRAFT"
      ],
      [
        "SERIES",
        "DRAFT"
      ],
      [
        "COLLECTION",
        "ACTIVE"
      ]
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
// L38
expect(
            await prisma.archive.findUnique({ where: { id } }),
        ).toMatchObject({
            status,
            type,
            name: "New",
            deletedAt: null,
        })
// L46
expect(await prisma.searchSyncOutbox.findMany()).toMatchObject([
            {
                operation: "UPSERT",
                entityType: "ARCHIVE",
                entityId: id,
                status: "PENDING",
            },
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L37　無法靜態確認 { id } 的值

```ts
await createArchive({ type, name: "New" })
```

<!-- sourceHash eb24219b9acec9e3ddd2ca10d3ed94f04536d6bfadb43732b1f8c9c46022be01 -->

<a id="case-2a8a931879f28e46ae8c0c9fdf5cf01ad186561c378136056ab8f2529d88f1d0"></a>

## delete requires active direct children and never accepts an empty scope

待分析 · backend/test/integration/archive-lifecycle.spec.ts#L56 列 1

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
// L63
expect(await validateArchiveChildren(root, [a])).toBe(true)
// L64
expect(await validateArchiveChildren(root, [b])).toBe(false)
// L65
expect(await validateArchiveChildren(archiveParent(a), [b])).toBe(true)
// L66
expect(await validateArchiveChildren(archiveParent(a), [b, c])).toBe(false)
// L67
expect(
        await validateArchiveChildren(archiveParent(randomUUID()), [c]),
    ).toBe(false)
// L70
expect(await validateArchiveChildren(root, [])).toBe(false)
// L71
expect(
        createArchiveDeletion({ parent: root, archiveIdList: [] }),
    ).rejects.toThrow("empty")
// L74
expect(await prisma.archiveDeletion.count()).toBe(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L57　無法靜態確認 a 的值

```ts
await seedArchive("A", "COLLECTION")
```

- L58　無法靜態確認 b 的值

```ts
await seedArchive("B")
```

- L59　無法靜態確認 c 的值

```ts
await seedArchive("C")
```

<!-- sourceHash 7a49a773f960aed43db863d79c4ef78486691ef5afeefe3f958df2b6f3a380f0 -->

<a id="case-9cad9d92286c11f1ae1f463af63d9b06394ac47dc77884ae3515fe1cf9ed7ec9"></a>

## partial and duplicate restore only resolve selected items in the matching batch

待分析 · backend/test/integration/archive-lifecycle.spec.ts#L76 列 1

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
// L89
expect(
        await restoreArchiveDeletion([
            command,
            { ...command, deletionId: randomUUID() },
        ]),
    ).toEqual([{ ...command, parent }])
// L106
expect(itemList).toHaveLength(3)
// L107
expect(itemList).toEqual(
        expect.arrayContaining([
            expect.objectContaining({
                archiveId: a,
                deletionId,
                resolution: "RESTORED",
                resolvedAt: expect.any(Date),
            }),
            expect.objectContaining({
                archiveId: b,
                deletionId,
                resolution: null,
                resolvedAt: null,
            }),
            expect.objectContaining({
                archiveId: a,
                deletionId: other.deletionId,
                resolution: null,
                resolvedAt: null,
            }),
        ]),
    )
// L130
expect(await read()).toEqual(itemList)
// L132
expect(await restoreArchiveDeletion([command])).toEqual([])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L77　無法靜態確認 a 的值

```ts
randomUUID()
```

- L78　無法靜態確認 b 的值

```ts
randomUUID()
```

- L79　無法靜態確認 parent 的值

```ts
archiveParent(randomUUID())
```

- L80　無法靜態確認 { deletionId } 的值

```ts
await createArchiveDeletion({
        parent,
        archiveIdList: [a, b, b],
    })
```

- L84　無法靜態確認 other 的值

```ts
await createArchiveDeletion({
        parent: root,
        archiveIdList: [a],
    })
```

- L88　無法靜態確認 command 的值

```ts
{ deletionId, excludedArchiveIdList: [b] }
```

- L95　無法靜態確認 result 的值

```ts
{
        deletionId,
        restoredRelationshipCount: 1,
        remainingArchiveIdList: [b],
    }
```

- L105　無法靜態確認 itemList 的值

```ts
await read()
```

<!-- sourceHash 946da20d46750256fb9c640297620f379eae069f1e3d568db06b6bffc91f1a1b -->

<a id="case-60590ee33972512f8d06a0669db7819aeb0466e487e1bfe7ab4455a96345f272"></a>

## fully resolved deletion leaves the active trash listing

待分析 · backend/test/integration/archive-lifecycle.spec.ts#L134 列 1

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
// L146
expect(await getTrashRootList({ page: 1, pageSize: 10 })).toMatchObject({
        deletionList: [],
        pagination: { total: 0 },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L135　無法靜態確認 { deletionId } 的值

```ts
await createArchiveDeletion({
        parent: root,
        archiveIdList: [randomUUID()],
    })
```

<!-- sourceHash 965cd9dd5e1ecf254f147b6c56e3bbde65f8ad09ed4c80b2d6c69637603add9d -->

<a id="case-278400b110159d48deb9758aca1e22247707f8e1b6c0a9961e8e601f73b59c84"></a>

## trash count protects a shared child and rejects traversal outside its batch

待分析 · backend/test/integration/archive-lifecycle.spec.ts#L151 列 1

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
// L163
expect(await getTrashRootList({ page: 1, pageSize: 10 })).toMatchObject({
        deletionList: [
            {
                id: deletionId,
                affectedArchiveCount: 1,
                selectedArchiveList: [{ archive: { id: a } }],
            },
        ],
    })
// L172
expect(
        getTrashChildren({
            type: "TRASH_CHILDREN",
            page: 1,
            pageSize: 1,
            parentId: c,
            deletionId,
        }),
    ).rejects.toThrow("Invalid trash parent")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L152　無法靜態確認 a 的值

```ts
await seedArchive("A", "COLLECTION")
```

- L153　無法靜態確認 b 的值

```ts
await seedArchive("B")
```

- L154　無法靜態確認 c 的值

```ts
await seedArchive("C")
```

- L155　無法靜態確認 { deletionId } 的值

```ts
await createArchiveDeletion({
        parent: root,
        archiveIdList: [a],
    })
```

<!-- sourceHash f7685fa4098e096e73ce62d6fa2aba65a49a12401ac3e3255c5af07b51cb84d5 -->

<a id="case-02e6e976d588651ed189f874d8ca33a95a6a1ea3fd0b1f55167ffaae4b445cb1"></a>

## trash children page includes only edges of the requested deletion

待分析 · backend/test/integration/archive-lifecycle.spec.ts#L182 列 1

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
// L193
expect(
        await getTrashChildren({
            type: "TRASH_CHILDREN",
            page: 1,
            pageSize: 1,
            parentId: a,
            deletionId,
        }),
    ).toMatchObject({
        archiveList: [{ archive: { id: b } }],
        pagination: { total: 1, hasNextPage: false },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L183　無法靜態確認 a 的值

```ts
await seedArchive("A", "COLLECTION")
```

- L184　無法靜態確認 b 的值

```ts
await seedArchive("B")
```

- L185　無法靜態確認 c 的值

```ts
await seedArchive("C")
```

- L186　無法靜態確認 { deletionId } 的值

```ts
await createArchiveDeletion({
        parent: root,
        archiveIdList: [a],
    })
```

<!-- sourceHash f864ae17b27ab1d0f0fb366fe9c31eea962a76f5ece89c972cca73ea3a24af47 -->

<a id="case-e89eaccc520e49e020597e60da3cb810199887c760ba515a954a194eab3a51e3"></a>

## collection sort does not reorder internal preview files or change the cover

待分析 · backend/test/integration/archive-lifecycle.spec.ts#L206 列 1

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
// L242
expect(page.archiveList.map((item) => item.currentFileId)).toEqual(
            fileList.map((item) => item.id),
        )
// L245
expect((await getArchiveCover(collection)).coverList).toEqual([
            { containerId: first, name: "Z.png", fileId: fileList[0].id },
        ])
// L253
expect(sorted.archiveList.map((item) => item.archive.id)).toEqual([
        other,
        work,
    ])
// L257
expect(
        await getArchiveOrderList({ parent: archiveParent(collection) }),
    ).toEqual({
        collectionRevision: "1",
        orderedChildIdList: [work, other],
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L207　無法靜態確認 collection 的值

```ts
await seedArchive("C", "COLLECTION")
```

- L208　無法靜態確認 work 的值

```ts
await seedArchive("Z")
```

- L209　無法靜態確認 other 的值

```ts
await seedArchive("A")
```

- L210　無法靜態確認 first 的值

```ts
await seedArchive("Z.png", "FILE_CONTAINER")
```

- L211　無法靜態確認 second 的值

```ts
await seedArchive("A.png", "FILE_CONTAINER")
```

- L216　無法靜態確認 fileList 的值

```ts
[first, second].map((container) => ({
        container,
        id: randomUUID(),
    }))
```

- L241　無法靜態確認 page 的值

```ts
ListArchiveResultSchema.parse(await query(work))
```

- L250　無法靜態確認 sorted 的值

```ts
await query(collection, [
        { field: "name", direction: "asc" },
    ])
```
