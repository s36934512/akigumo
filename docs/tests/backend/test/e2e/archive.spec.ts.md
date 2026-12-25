# backend/test/e2e/archive.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　18 / 0 / 18 / 0 / 125

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { ResponseSchema as orderResponse } from "#app/modules/archive/archive-order/api/schema.js"; // backend/src/modules/archive/archive-order/api/schema.ts
import { ResponseSchema as parentResponse } from "#app/modules/archive/archive-parents/api/schema.js"; // backend/src/modules/archive/archive-parents/api/schema.ts
import {
    archiveParent,
    root,
    seedArchive,
    seedPlacement,
} from "../support/archive.js"; // backend/test/support/archive.ts
import { useBackend } from "../support/http.js"; // backend/test/support/http.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 6ba3cd757d32271df6f4fca7aa2006a84909fc8305311b47ff49adfa7f742edd -->

<a id="case-20752ead956114345df76b9adb0eb7cda684d30825e20529590ee9a5c31bd103"></a>

## rejects invalid writes before creating a workflow

待分析 · backend/test/e2e/archive.spec.ts#L19 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L28
expect((await send(path, input)).status).toBe(400)
// L29
expect(await prisma.workflowState.count()).toBe(0)
// L30
expect(await prisma.outbox.count()).toBe(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 0e3629e8f803529ebf00dcead5f3aa079ef03f55fd51fcb4905a14f573310a62 -->

<a id="case-7cd2cd003e7dd0df9a8bf871cc6458e9537ac3ac02aa2bbf1f8f52b63e1202c1"></a>

## creates a root work, attaches it twice without duplicating or losing either parent, and reorders one scope

待分析 · backend/test/e2e/archive.spec.ts#L33 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L42
expect(created).toMatchObject({ status: "SUCCESS", lastError: null })
// L46
expect(work.status).toBe("DRAFT")
// L49
expect(
            (await submit("/archive/attach", {
                parentList: [parent],
                childArchiveIdList,
            }))
                .status,
        ).toBe("SUCCESS")
// L57
expect(response.status).toBe(200)
// L58
expect(parentResponse.parse(await response.json()).parentList).toEqual([
        root,
        { ...parent, archiveType: "COLLECTION", name: "Collection" },
    ])
// L64
expect(result.status).toBe(200)
// L67
expect(await readOrder()).toEqual([sibling, work.id])
// L68
expect(
        (
            await submit("/archive/reorder", {
                parent,
                orderedArchiveIdList: [work.id, sibling],
            })
        ).status,
    ).toBe("SUCCESS")
// L76
expect(await readOrder()).toEqual([work.id, sibling])
// L77
expect(await prisma.archive.count()).toBe(3)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L34　無法靜態確認 parentId 的值

```ts
await seedArchive("Collection", "COLLECTION")
```

- L35　無法靜態確認 sibling 的值

```ts
await seedArchive("Sibling")
```

- L37　無法靜態確認 parent 的值

```ts
archiveParent(parentId)
```

- L38　無法靜態確認 created 的值

```ts
await submit("/archive/create", {
        name: "  Autumn  ",
        type: "WORK",
    })
```

- L43　無法靜態確認 work 的值

```ts
await prisma.archive.findFirstOrThrow({
        where: { name: "Autumn" },
    })
```

- L47　無法靜態確認 childArchiveIdList 的值

```ts
[work.id]
```

- L48　可變測資

```ts
n = 0
```

- L56　無法靜態確認 response 的值

```ts
await send("/archive/parents", { archiveId: work.id })
```

- L63　無法靜態確認 result 的值

```ts
await send("/archive/order-list", { parent })
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 6e61e5d14d2befa320261f2475cf17dc50e2b7e806cf3c416011e99fd6bd14e6 -->

<a id="case-3f4a89aff341f9d5b41351f5a60de16419fb885e4c88dbb8602b0f347522b96a"></a>

## attaching an ancestor must not create a containment cycle

待分析 · backend/test/e2e/archive.spec.ts#L80 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L92
expect({ cycles: records.length, status: outcome.status }).toEqual({
        cycles: 0,
        status: "FAILED",
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L81　無法靜態確認 a 的值

```ts
await seedArchive("A", "COLLECTION")
```

- L82　無法靜態確認 b 的值

```ts
await seedArchive("B", "COLLECTION")
```

- L84　無法靜態確認 outcome 的值

```ts
await submit("/archive/attach", {
        parentList: [archiveParent(b)],
        childArchiveIdList: [a],
    })
```

- L88　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        "MATCH (a:Archive {id:$a})-[:CONTAINS*1..]->(a) RETURN a.id",
        { a },
    )
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 0875b8e7bcd00436d3def124270cec2cb7fe40bcfd8334716edfff21d304d576 -->

<a id="case-3ebe482a119a61a3db8648fe5606c464e070642cd512ab8c514dc866e9b53ffe"></a>

## missing Archive detail follows the documented 404 response

待分析 · backend/test/e2e/archive.spec.ts#L98 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L99
expect(
        (await send("/archive/id", { archiveId: randomUUID() })).status,
    ).toBe(404)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 9dc920448f937ff22b74eab6289c62ea01c41c5eeb477b1c9d9f07874b9e401e -->

<a id="case-61a314b5aa85a2f34a28e2f03973398b5e1f5dda3e9c6eb73a5e0d3ebc0b9d31"></a>

## deleting a subtree preserves the external parent's shared descendants and a prior batch

待分析 · backend/test/e2e/archive.spec.ts#L104 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L122
expect(outcome.status).toBe("SUCCESS")
// L126
expect(batch).toMatchObject({
        parentType: "ROOT",
        itemList: [{ archiveId: a, resolution: null }],
    })
// L134
expect(edgeList).toHaveLength(6)
// L135
expect(edgeList).toEqual(
        expect.arrayContaining([
            { parent: "ROOT", child: a, batch: batch.id, deleted: true },
            { parent: "ROOT", child: b, batch: null, deleted: false },
            { parent: a, child: shared, batch: batch.id, deleted: true },
            { parent: b, child: shared, batch: null, deleted: false },
            { parent: shared, child: leaf, batch: null, deleted: false },
            { parent: a, child: old, batch: oldBatch, deleted: true },
        ]),
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L105　無法靜態確認 a 的值

```ts
await seedArchive("Deleted", "COLLECTION")
```

- L106　無法靜態確認 b 的值

```ts
await seedArchive("Outside", "COLLECTION")
```

- L107　無法靜態確認 shared 的值

```ts
await seedArchive("Shared", "SERIES")
```

- L108　無法靜態確認 leaf 的值

```ts
await seedArchive("Leaf")
```

- L109　無法靜態確認 old 的值

```ts
await seedArchive("Older")
```

- L110　無法靜態確認 oldBatch 的值

```ts
randomUUID()
```

- L117　無法靜態確認 outcome 的值

```ts
await submit(
        "/archive",
        { parent: root, archiveIdList: [a] },
        "DELETE",
    )
```

- L123　無法靜態確認 batch 的值

```ts
await prisma.archiveDeletion.findFirstOrThrow({
        include: { itemList: true },
    })
```

- L130　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        "MATCH (p)-[r:CONTAINS]->(n) RETURN coalesce(p.id,'ROOT') AS parent,n.id AS child,r.deletionId AS batch,r.deletedAt IS NOT NULL AS deleted",
    )
```

- L133　無法靜態確認 edgeList 的值

```ts
records.map((r) => r.toObject())
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 7e681225039aad0c64869b71f950d30021bb1a780dce1998c3ad0cff956e9a58 -->

<a id="case-8defe48f9931804d585feb568ba08da61baf7d4274dbd13b4f38d28f1e2486cb"></a>

## partial restore reactivates only requested placements and reconciles the relational ledger

待分析 · backend/test/e2e/archive.spec.ts#L146 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L166
expect(records.map((r) => r.toObject())).toEqual([
        { id: a, batch: null, deleted: false },
        { id: b, batch: batch.id, deleted: true },
        { id: other, batch: otherId, deleted: true },
    ])
// L171
expect.soft(outcome).toMatchObject({ status: "SUCCESS", lastError: null })
// L175
expect(itemList.find((item) => item.archiveId === a)).toMatchObject({
        resolution: "RESTORED",
        resolvedAt: expect.any(Date),
    })
// L179
expect(itemList.find((item) => item.archiveId === b)).toMatchObject({
        resolution: null,
        resolvedAt: null,
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L147　無法靜態確認 a 的值

```ts
await seedArchive("A")
```

- L148　無法靜態確認 b 的值

```ts
await seedArchive("B")
```

- L149　無法靜態確認 other 的值

```ts
await seedArchive("Earlier")
```

- L150　無法靜態確認 batch 的值

```ts
await prisma.archiveDeletion.create({
        data: {
            parentType: "ROOT",
            itemList: { create: [{ archiveId: a }, { archiveId: b }] },
        },
    })
```

- L156　無法靜態確認 otherId 的值

```ts
randomUUID()
```

- L160　無法靜態確認 outcome 的值

```ts
await submit("/archive/restore", [
        { deletionId: batch.id, excludedArchiveIdList: [b] },
    ])
```

- L163　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        "MATCH (:Root)-[r:CONTAINS]->(a) RETURN a.id AS id,r.deletionId AS batch,r.deletedAt IS NOT NULL AS deleted ORDER BY r.position",
    )
```

- L172　無法靜態確認 itemList 的值

```ts
await prisma.archiveDeletionItem.findMany({
        where: { deletionId: batch.id },
    })
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash f3f76ab3bc3c0422a4f826db0ec1101a67e86620013bacb77d1d7ab106e394b3 -->

<a id="case-25fde920e3142dfecde0d2a80421ae6474fb3371be38f05c46ba814c11dc52f4"></a>

## out-of-scope exclusion leaves the entire batch deleted

待分析 · backend/test/e2e/archive.spec.ts#L184 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L193
expect(outcome.status).toBe("FAILED")
// L198
expect(records.map((r) => r.get("batch"))).toEqual([batch.id])
// L199
expect(await prisma.archiveDeletionItem.findFirst()).toMatchObject({
        archiveId: id,
        resolvedAt: null,
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L185　無法靜態確認 id 的值

```ts
await seedArchive("A")
```

- L186　無法靜態確認 batch 的值

```ts
await prisma.archiveDeletion.create({
        data: { parentType: "ROOT", itemList: { create: { archiveId: id } } },
    })
```

- L190　無法靜態確認 outcome 的值

```ts
await submit("/archive/restore", [
        { deletionId: batch.id, excludedArchiveIdList: [randomUUID()] },
    ])
```

- L194　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        "MATCH (:Root)-[r:CONTAINS]->(:Archive {id:$id}) WHERE r.deletedAt IS NOT NULL RETURN r.deletionId AS batch",
        { id },
    )
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 1c118eb93b92870efcd03ebd5fac1d1a1c55ff79a75b54ef272a5fdd4bfd8a76 -->

<a id="case-860ed36ccfdb54ef741546c30df0c23035f96937bb2b113b795b8e3bacd4e27d"></a>

## create respects the current parent picker restriction %s → %s

待分析 · backend/test/e2e/archive.spec.ts#L205 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 205,
    "value": [
      [
        "WORK",
        "WORK"
      ],
      [
        "SERIES",
        "COLLECTION"
      ]
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L222
expect(records).toHaveLength(0)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L211　無法靜態確認 parentId 的值

```ts
await seedArchive("Parent", parentType)
```

- L218　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
            "MATCH (:Archive {id:$parentId})-[:CONTAINS]->(n:Archive) RETURN n.id",
            { parentId },
        )
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 4483c5bfa235c2c8a1bb69086ffa29ff79f722f5e53c9365dac63d5cfb59a6fc -->

<a id="case-13d09f243ce52e12b5ff3925b5fc67abfc3c213fad43953501965a098336fa5e"></a>

## create supports a WORK shared by SERIES and COLLECTION without implicit ROOT

待分析 · backend/test/e2e/archive.spec.ts#L225 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L236
expect(outcome.status).toBe("SUCCESS")
// L241
expect(parentResponse.parse(await response.json()).parentList).toEqual([
        {
            ...archiveParent(collection),
            archiveType: "COLLECTION",
            name: "Collection",
        },
        { ...archiveParent(series), archiveType: "SERIES", name: "Series" },
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L226　無法靜態確認 series 的值

```ts
await seedArchive("Series", "SERIES")
```

- L227　無法靜態確認 collection 的值

```ts
await seedArchive("Collection", "COLLECTION")
```

- L230　無法靜態確認 parentList 的值

```ts
[archiveParent(series), archiveParent(collection)]
```

- L231　無法靜態確認 outcome 的值

```ts
await submit("/archive/create", {
        name: "Shared",
        type: "WORK",
        parentList,
    })
```

- L237　無法靜態確認 work 的值

```ts
await prisma.archive.findFirstOrThrow({
        where: { name: "Shared" },
    })
```

- L240　無法靜態確認 response 的值

```ts
await send("/archive/parents", { archiveId: work.id })
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash af6fba6f2e4128d6ca7b9ed1290a9c94387c16bc9d038052e038d79ba7a312c3 -->

<a id="case-5667f78c81d1681ffe6fd8515310499c5059103f976ba73b66e107b264b3ff28"></a>

## reorder accepts the complete active list even with a deleted placement

待分析 · backend/test/e2e/archive.spec.ts#L250 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L261
expect(await order()).toEqual([a, c])
// L266
expect({ status: result.status, order: await order() }).toEqual({
        status: "SUCCESS",
        order: [c, a],
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L251　無法靜態確認 a 的值

```ts
await seedArchive("A")
```

- L252　無法靜態確認 b 的值

```ts
await seedArchive("B")
```

- L253　無法靜態確認 c 的值

```ts
await seedArchive("C")
```

- L262　無法靜態確認 result 的值

```ts
await submit("/archive/reorder", {
        parent: root,
        orderedArchiveIdList: [c, a],
    })
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash fd8d80be5c98c811ce0daac8a82a85202cb4a77b86c65414d244f0528909b5c9 -->

<a id="case-181bd6ec804316c78a5bf9336f0b769f718ddc672376089bc233e6620270d4af"></a>

## concurrent reorders of the same snapshot commit once under the parent lock

待分析 · backend/test/e2e/archive.spec.ts#L272 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "workflowIdList",
    "line": 285,
    "value": []
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L295
expect(response.status).toBe(202)
// L308
expect
        .poll(async () => (await readStatusList()).sort(), {
            timeout: 15000,
            interval: 200,
        })
        .toEqual(["FAILED", "SUCCESS"])
// L316
expect(await order.json()).toEqual({
        collectionRevision: "2",
        orderedChildIdList: orderList[winner],
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L273　無法靜態確認 a 的值

```ts
await seedArchive("A")
```

- L274　無法靜態確認 b 的值

```ts
await seedArchive("B")
```

- L275　無法靜態確認 c 的值

```ts
await seedArchive("C")
```

- L279　無法靜態確認 session 的值

```ts
driver.session()
```

- L280　無法靜態確認 tx 的值

```ts
session.beginTransaction()
```

- L281　無法靜態確認 orderList 的值

```ts
[
        [c, a, b],
        [b, c, a],
    ]
```

- L290　無法靜態確認 response 的值

```ts
await send("/archive/reorder", {
                parent: root,
                expectedCollectionRevision: "1",
                orderedArchiveIdList,
            })
```

- L314　無法靜態確認 winner 的值

```ts
(await readStatusList()).indexOf("SUCCESS")
```

- L315　無法靜態確認 order 的值

```ts
await send("/archive/order-list", { parent: root })
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash f9ac2f03981a817e6f7caba15bafcc39246ca8845277012f927de7abf57d661c -->

<a id="case-a9926fd566d0dd736a0cce676638adf056128f52eadb71a6299a1bf21140ce35"></a>

## reorder commits one revision, isolates shared placements and rejects stale or foreign IDs

待分析 · backend/test/e2e/archive.spec.ts#L322 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L346
expect(snapshot.orderedChildIdList).toEqual(idList)
// L363
expect(await (await get("/archive/reorder/" + result.id)).json()).toEqual({
        status: "SUCCESS",
    })
// L366
expect(await readOrder(parentId)).toEqual({
        collectionRevision: "2",
        orderedChildIdList: input.orderedArchiveIdList,
    })
// L370
expect(await readOrder(otherId)).toEqual(snapshot)
// L371
expect((await readPage(cursor)).status).toBe(409)
// L380
expect(records).toHaveLength(1)
// L381
expect(
        (await send("/archive/reorder", { ...input, orderedArchiveIdList: idList })).status,
    ).toBe(409)
// L388
expect(
            (
                await send("/archive/reorder", {
                    parent,
                    expectedCollectionRevision: "2",
                    orderedArchiveIdList,
                })
            ).status,
        ).toBe(409)
// L398
expect(await prisma.workflowState.count()).toBe(1)
// L399
expect((await readOrder(parentId)).orderedChildIdList).toEqual(input.orderedArchiveIdList)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L323　無法靜態確認 parentId 的值

```ts
await seedArchive("Parent", "COLLECTION")
```

- L324　無法靜態確認 otherId 的值

```ts
await seedArchive("Other", "COLLECTION")
```

- L325　無法靜態確認 parent 的值

```ts
archiveParent(parentId)
```

- L326　無法靜態確認 idList 的值

```ts
await Promise.all(["A", "B", "C", "D"].map((name) => seedArchive(name)))
```

- L327　無法靜態確認 [a, b, c, d] 的值

```ts
idList
```

- L332　無法靜態確認 fileId 的值

```ts
randomUUID()
```

- L345　無法靜態確認 snapshot 的值

```ts
await readOrder(parentId)
```

- L356　無法靜態確認 cursor 的值

```ts
(await (await readPage()).json()).data.pagination.nextCursor
```

- L357　無法靜態確認 input 的值

```ts
{
        parent,
        expectedCollectionRevision: snapshot.collectionRevision,
        orderedArchiveIdList: [b, d, a, c],
    }
```

- L362　無法靜態確認 result 的值

```ts
await submit("/archive/reorder", input)
```

- L372　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        `
        MATCH (a:Archive {id:$a})-[:DISPLAY_AS]->(:File {id:$fileId})-[:NEXT]->(:File),
              (a)-[:COVER {position:0}]->(:FileContainer)
        RETURN a.id
    `,
        { a, fileId },
    )
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 194ec41b9f95de387ab1a8286597e472488f9594e02357e88d745f6511405618 -->

<a id="case-024987bc9e0ca71d45a19a9ab1b9407998c0a0979d7435b086e793dd8bb6ddfc"></a>

## a membership change invalidates an HTTP cursor, malformed input is a client error

待分析 · backend/test/e2e/archive.spec.ts#L402 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L411
expect(first.status).toBe(200)
// L413
expect(page).toMatchObject({
        type: "LIST_ARCHIVE",
        data: {
            archiveList: [
                {
                    archive: { id: a },
                    placement: { parent: root, position: "a0" },
                },
            ],
            pagination: { total: 2, nextCursor: expect.any(String) },
        },
    })
// L425
expect((await read("bad")).status).toBe(400)
// L426
expect(
        (await submit("/archive/create", { name: "New", type: "WORK" })).status,
    ).toBe("SUCCESS")
// L430
expect(stale.status).toBe(409)
// L431
expect(await stale.text()).toBe("CURSOR_STALE")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L403　無法靜態確認 a 的值

```ts
await seedArchive("A")
```

- L404　無法靜態確認 b 的值

```ts
await seedArchive("B")
```

- L407　無法靜態確認 query 的值

```ts
{ type: "LIST_ARCHIVE", scope: root, pageSize: 1 }
```

- L410　無法靜態確認 first 的值

```ts
await read()
```

- L412　無法靜態確認 page 的值

```ts
await first.json()
```

- L429　無法靜態確認 stale 的值

```ts
await read(page.data.pagination.nextCursor)
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 311923bd193a1d7d75dbbb48521ab333919339aaefc6191816431544069e7498 -->

<a id="case-9ef93a2626fd9bb4a49b765d38c6a67a3598869cd57c7b88283f8d73264f68d2"></a>

## cover update persists the selected order and clearing restores placement order

待分析 · backend/test/e2e/archive.spec.ts#L433 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L449
expect(
            (
                await submit("/archive/cover/update", {
                    archiveId,
                    orderedContainerIdList,
                })
            ).status,
        ).toBe("SUCCESS")
// L459
expect(await update([b, a])).toMatchObject({
        custom: true,
        coverList: [{ containerId: b }, { containerId: a }],
    })
// L463
expect(await update([])).toMatchObject({
        custom: false,
        coverList: [{ containerId: a }],
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L434　無法靜態確認 archiveId 的值

```ts
await seedArchive("Work")
```

- L435　無法靜態確認 a 的值

```ts
await seedArchive("A", "FILE_CONTAINER")
```

- L436　無法靜態確認 b 的值

```ts
await seedArchive("B", "FILE_CONTAINER")
```

- L440　無法靜態確認 file 的值

```ts
await prisma.file.create({
            data: { physicalPath: import.meta.filename, mimeType: "image/png" },
        })
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 34d58e5bdd78fc998e66afaaadb3bb1f8136c042d5e8206152ceacc66323ae43 -->

<a id="case-e8ac73acb00a8e9099afde9aec0b7be073292c24cdb1c65c2c077c06ae5d686f"></a>

## attach previews and commits the complete product once with independent positions

待分析 · backend/test/e2e/archive.spec.ts#L469 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L482
expect(preview.status).toBe(200)
// L483
expect(await preview.json()).toMatchObject({
        candidateList: expect.arrayContaining([
            { id: "ROOT", existingCount: 2 },
            { id: a, existingCount: 1 },
            { id: b, existingCount: 0 },
        ]),
    })
// L494
expect(await children.json()).toEqual({
        targetNameList: ["B"],
        candidateList: expect.arrayContaining([
            { id: x, existingCount: 0 },
            { id: y, existingCount: 0 },
        ]),
    })
// L503
expect(state.status).toBe("SUCCESS")
// L504
expect(await (await get("/archive/attach/" + state.id)).json()).toEqual({
            status: "SUCCESS",
        })
// L515
expect(records.map((r) => [...r.values()])).toEqual([
        ["A", "X", "a5", 2],
        ["A", "Y", "a6", 2],
        ["B", "X", "a0", 3],
        ["B", "Y", "a1", 3],
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L470　無法靜態確認 a 的值

```ts
await seedArchive("A", "COLLECTION")
```

- L471　無法靜態確認 b 的值

```ts
await seedArchive("B", "SERIES")
```

- L472　無法靜態確認 x 的值

```ts
await seedArchive("X")
```

- L473　無法靜態確認 y 的值

```ts
await seedArchive("Y")
```

- L476　無法靜態確認 childArchiveIdList 的值

```ts
[x, y]
```

- L477　無法靜態確認 parentList 的值

```ts
[archiveParent(a), archiveParent(b)]
```

- L478　無法靜態確認 preview 的值

```ts
await send("/archive/attach/candidates", {
        target: { childArchiveIdList },
        candidateIdList: [a, b, x],
    })
```

- L490　無法靜態確認 children 的值

```ts
await send("/archive/attach/candidates", {
        target: { parent: archiveParent(b) },
        candidateIdList: [a, b, x, y],
    })
```

- L501　可變測資

```ts
i = 0
```

- L502　無法靜態確認 state 的值

```ts
await submit("/archive/attach", { parentList, childArchiveIdList })
```

- L508　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
        `
        MATCH (p:Archive)-[r:CONTAINS]->(c) WHERE p.id IN [$a,$b]
        RETURN p.name AS name,c.name AS child,r.position AS pos,toFloat(p._collectionRevision) AS rev
        ORDER BY name,pos`,
        { a, b },
    )
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 4bf34a60002c6441d90505c2eb2f3e336a45598aebcbbf5b6a59d7143d4d3848 -->

<a id="case-a38e0a814e2f4177d6f2505c9017eab48c39ad526e00f1907ea8af532a70c5aa"></a>

## attach rejects a mixed invalid batch and keeps Trash markers and revisions intact

待分析 · backend/test/e2e/archive.spec.ts#L523 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L548
expect(state.status).toBe("FAILED")
// L552
expect(records[0].get("markerList")).toEqual([deletionId])
// L553
expect(Number(records[0].get("total"))).toBe(4)
// L554
expect(Number(records[0].get("rev"))).toBe(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L524　無法靜態確認 a 的值

```ts
await seedArchive("A", "COLLECTION")
```

- L525　無法靜態確認 b 的值

```ts
await seedArchive("B", "COLLECTION")
```

- L526　無法靜態確認 c 的值

```ts
await seedArchive("C", "COLLECTION")
```

- L527　無法靜態確認 d 的值

```ts
await seedArchive("D", "COLLECTION")
```

- L528　無法靜態確認 work 的值

```ts
await seedArchive("Work")
```

- L529　無法靜態確認 series 的值

```ts
await seedArchive("Series", "SERIES")
```

- L530　無法靜態確認 file 的值

```ts
await seedArchive("File", "FILE_CONTAINER")
```

- L531　無法靜態確認 deletionId 的值

```ts
randomUUID()
```

- L544　無法靜態確認 state 的值

```ts
await submit("/archive/attach", {
            parentList: [root, archiveParent(parentId)],
            childArchiveIdList: [series === parentId ? work : series, childId],
        })
```

- L550　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(`MATCH (p)-[r:CONTAINS]->(c:Archive)
        RETURN count(r) AS total, collect(r.deletionId) AS markerList, max(p._collectionRevision) AS rev`)
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 132c5711b68eb4866e0ff44d5c0de773cd9df52bc891bc147319228d5d9f87a8 -->

<a id="case-d30b49317464d09a5fae51cf286980d7082e9435d46bfa2a10ec9ece34dd3119"></a>

## attach serializes opposite concurrent edges and rejects a cycle across disjoint writes

待分析 · backend/test/e2e/archive.spec.ts#L557 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L574
expect(resultList.map((result) => result.status).sort()).toEqual(["FAILED", "SUCCESS"])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L558　無法靜態確認 [a, b, c, d] 的值

```ts
await Promise.all(
        ["A", "B", "C", "D"].map((name) => seedArchive(name, "COLLECTION")),
    )
```

- L563　無法靜態確認 resultList 的值

```ts
await Promise.all(
        [
            [b, c],
            [d, a],
        ].map(([parentId, childId]) =>
            submit("/archive/attach", {
                parentList: [archiveParent(parentId)],
                childArchiveIdList: [childId],
            }),
        ),
    )
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 2a93e28197b2efa2048c30632a3bae3d736c0b33c44e9d9e2b31f7404698621a -->

<a id="case-4c2f519b4ef8a669b24d5ddd996c50345160131e907f1a5677dba55005423405"></a>

## attach handles one child with multiple parents and one parent with multiple children

待分析 · backend/test/e2e/archive.spec.ts#L577 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L17

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L583
expect(
        (
            await submit("/archive/attach", {
                parentList: [root, parent, archiveParent(b)],
                childArchiveIdList: [x],
            })
        ).status,
    ).toBe("SUCCESS")
// L591
expect(
        (await submit("/archive/attach", { parentList: [parent], childArchiveIdList: [x, y] }))
            .status,
    ).toBe("SUCCESS")
// L596
expect(parentResponse.parse(await response.json()).parentList).toHaveLength(3)
// L598
expect(orderResponse.parse(await order.json()).orderedChildIdList).toEqual([x, y])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L578　無法靜態確認 a 的值

```ts
await seedArchive("A", "COLLECTION")
```

- L579　無法靜態確認 b 的值

```ts
await seedArchive("B", "SERIES")
```

- L580　無法靜態確認 x 的值

```ts
await seedArchive("X")
```

- L581　無法靜態確認 y 的值

```ts
await seedArchive("Y")
```

- L582　無法靜態確認 parent 的值

```ts
archiveParent(a)
```

- L595　無法靜態確認 response 的值

```ts
await send("/archive/parents", { archiveId: x })
```

- L597　無法靜態確認 order 的值

```ts
await send("/archive/order-list", { parent })
```

- L17　無法靜態確認 { get, send, submit } 的值

```ts
useBackend()
```
