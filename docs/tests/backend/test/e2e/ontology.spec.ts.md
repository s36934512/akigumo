# backend/test/e2e/ontology.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　5 / 0 / 5 / 0 / 43

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { driver } from "#app/infrastructure/database/neo4j.js"; // backend/src/infrastructure/database/neo4j.ts
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { sseStream } from "#app/infrastructure/sse/sse.js"; // backend/src/infrastructure/sse/sse.ts
import { ResponseSchema as relationshipResponse } from "#app/modules/ontology/ontology-relationship/api/schema.js"; // backend/src/modules/ontology/ontology-relationship/api/schema.ts
import { ResponseSchema as resolverResponse } from "#app/modules/ontology/ontology-resolver/api/schema.js"; // backend/src/modules/ontology/ontology-resolver/api/schema.ts
import { searchConcept } from "#app/modules/search/index/ontology/service.js"; // backend/src/modules/search/index/ontology/service.ts
import { seedArchive } from "../support/archive.js"; // backend/test/support/archive.ts
import { useBackend } from "../support/http.js"; // backend/test/support/http.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 903e9215f1dbaa8db35f8213a3fa01d5a4d926e47805e45948cf52f5ea925265 -->

<a id="case-9bffdc77061e12930fb683690b5a59d75d4ed550e9e39c9879cc5873e57b93c0"></a>

## register, re-register and delete converge across SQL, graph and search

待分析 · backend/test/e2e/ontology.spec.ts#L16 列 1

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
// L19
expect((await submit("/ontology/registry", [{ name }])).status).toBe(
            "SUCCESS",
        )
// L23
expect(conceptList).toHaveLength(1)
// L37
expect(response.status).toBe(200)
// L40
expect(await readGraph()).toEqual([false])
// L41
expect.poll(search, { timeout: 10000 }).toMatchObject({
        archive: { resultList: [] },
        concept: { resultList: [{ id }] },
    })
// L45
expect(
        await prisma.searchSyncOutbox.count({ where: { entityId: id } }),
    ).toBe(1)
// L48
expect(
        (await submit("/ontology", { conceptIdList: [id] }, "DELETE")).status,
    ).toBe("SUCCESS")
// L51
expect(await readGraph()).toEqual([true])
// L52
expect(await prisma.concept.findUnique({ where: { id } })).toMatchObject({
        deletedAt: expect.any(Date),
    })
// L56
expect(response.status).toBe(200)
// L57
expect(await response.json()).toMatchObject({
        conceptList: [],
        pagination: { total: 0 },
    })
// L61
expect.poll(search, { timeout: 10000 }).toMatchObject({
        concept: { resultList: [] },
    })
// L65
expect
        .poll(async () => (await searchConcept(name, { limit: 1, offset: 0 })).hits, {
            timeout: 10000,
        })
        .toEqual([])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L17　無法靜態確認 name 的值

```ts
"Altostratus" + randomUUID().replaceAll("-", "")
```

- L18　可變測資

```ts
i = 0
```

- L22　無法靜態確認 conceptList 的值

```ts
await prisma.concept.findMany({ where: { name } })
```

- L24　無法靜態確認 id 的值

```ts
conceptList[0].id
```

- L26　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
            "MATCH (c:Concept {id:$id}) RETURN c:Delete AS deleted",
            { id },
        )
```

- L33　無法靜態確認 response 的值

```ts
await send("/search", {
            keyword: name,
            targetList: ["CONCEPT"],
        })
```

- L55　無法靜態確認 response 的值

```ts
await send("/ontology/query", { search: name })
```

- L14　無法靜態確認 { send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash f4a95bc40a4b932f7760645363ea92ed5001080085153e63443911941ea24b55 -->

<a id="case-ad83779060e72fbf4652c14157fd9af3a5112c802d7845535760d4103aa0d993"></a>

## pair updates on %s version the same key with the correct VALUE set

待分析 · backend/test/e2e/ontology.spec.ts#L71 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 71,
    "value": [
      "Archive",
      "Concept"
    ]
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
// L78
expect(
                (await submit("/ontology/registry", [{ name: "Subject" }]))
                    .status,
            ).toBe("SUCCESS")
// L94
expect((await pair({ name: "Season" }, "Autumn")).status).toBe(
            "SUCCESS",
        )
// L100
expect((await pair({ id: key.id }, "Winter")).status).toBe("SUCCESS")
// L107
expect(records.map((record) => record.toObject())).toEqual([
            { value: "Autumn", active: false },
            ...(kind === "Concept" ? [{ value: "Autumn", active: true }] : []),
            { value: "Winter", active: true },
        ])
// L112
expect(await prisma.concept.count({ where: { name: "Season" } })).toBe(
            1,
        )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L89　無法靜態確認 path 的值

```ts
kind === "Archive" ? "/archive/concept-pair" : "/ontology/pair"
```

- L97　無法靜態確認 key 的值

```ts
await prisma.concept.findFirstOrThrow({
            where: { name: "Season" },
        })
```

- L101　無法靜態確認 { records } 的值

```ts
await driver.executeQuery(
            `MATCH ({id:$targetId})-[:WITH]->(s:Statement)-[:ABOUT_KEY]->(:Concept {id:$keyId})
 MATCH (s)-[:WITH]->(v:Concept)
 RETURN v.name AS value,s.validTo IS NULL AS active ORDER BY value,active`,
            { targetId, keyId: key.id },
        )
```

- L14　無法靜態確認 { send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 17172b6830f08a978eaecc27519bfa2d8b0f312b87bf1a4c27fabba463d5248f -->

<a id="case-61adad7a6c15cac967d4841d50e64e122dc8b18acb0f29bbd6a94e9514f9360e"></a>

## resolver ROOT returns the discriminated response declared by OpenAPI

待分析 · backend/test/e2e/ontology.spec.ts#L117 列 1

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
// L123
expect(response.status).toBe(200)
// L125
expect(result).toMatchObject({
        operation: "ROOT",
        data: {
            isolated: { nodeList: [], pagination: { total: 0 } },
            keyOnly: { nodeList: [], pagination: { total: 0 } },
        },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L118　無法靜態確認 response 的值

```ts
await send("/ontology/resolver", {
        operation: "ROOT",
        isolated: {},
        keyOnly: {},
    })
```

- L124　無法靜態確認 result 的值

```ts
resolverResponse.parse(await response.json())
```

- L14　無法靜態確認 { send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash f71f324f1bf38a1a21ebb0647b0888242dbef9b35cd8445ff2fa7eb6908612cf -->

<a id="case-6a6705f3accf55b0dd9ce9785d2b074e36446419c8903448a915b74d21e3d36b"></a>

## Concept pairs version only the selected statement and refresh all three roles

待分析 · backend/test/e2e/ontology.spec.ts#L134 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "nameList",
    "line": 135,
    "value": [
      "Alias",
      "Country",
      "Located in",
      "Place",
      "Region"
    ]
  },
  {
    "name": "path",
    "line": 158,
    "value": "/ontology/pair"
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
// L136
expect(
        (
            await submit(
                "/ontology/registry",
                nameList.map((name) => ({ name })),
            )
        ).status,
    ).toBe("SUCCESS")
// L150
expect(
        (
            await submit("/ontology/equivalence", {
                action: "add",
                itemList: [{ sourceId: place, targetId: alias }],
            })
        ).status,
    ).toBe("SUCCESS")
// L186
expect((await submit(path, [create(alias, key, region)])).status).toBe(
        "SUCCESS",
    )
// L191
expect((await submit(path, [original])).status).toBe("SUCCESS")
// L193
expect(first).toMatchObject({
        subject: { id: place, entityType: "CONCEPT" },
        keyConceptId: key,
        valueList: [{ id: country, entityType: "CONCEPT" }],
    })
// L198
expect(await read(country)).toEqual([first])
// L199
expect(await read(key)).toHaveLength(2)
// L200
expect(await read(place, true)).toHaveLength(2)
// L201
expect((await submit(path, [original])).status).toBe("SUCCESS")
// L203
expect(activeList).toHaveLength(1)
// L205
expect(active.id).toBe(first.id)
// L206
expect((await submit(path, [retire(alias, active.id)])).status).toBe(
        "FAILED",
    )
// L209
expect(
        (
            await submit(path, [
                retire(place, active.id),
                create(country, region, randomUUID()),
            ])
        ).status,
    ).toBe("FAILED")
// L217
expect(await read(place)).toEqual([active])
// L218
expect(
        (
            await submit(path, [
                retire(place, active.id),
                create(country, region, place),
            ])
        ).status,
    ).toBe("SUCCESS")
// L227
expect((await submit(path, [retire(place, first.id)])).status).toBe(
        "FAILED",
    )
// L230
expect(await explore(place)).toEqual([
        expect.objectContaining({
            statementId: edited.id,
            participantList: expect.arrayContaining([
                { conceptId: country, role: "SUBJECT" },
                { conceptId: region, role: "KEY" },
                { conceptId: place, role: "VALUE" },
            ]),
        }),
    ])
// L240
expect(await read(key)).toEqual(aliasList)
// L241
expect((await submit(path, [retire(country, edited.id)])).status).toBe(
        "SUCCESS",
    )
// L244
expect(await read(place)).toEqual([])
// L245
expect(await explore(country)).toEqual([])
// L246
expect(await read(alias)).toEqual(aliasList)
// L247
expect(await read(place, true)).toEqual(aliasList)
// L258
expect(root.data.isolated.nodeList.map((item) => item.id).sort()).toEqual(
        [place, country].sort(),
    )
// L261
expect(root.data.keyOnly.nodeList.map((item) => item.id)).toEqual([key])
// L263
expect(eventList.map((entry) => JSON.parse(entry.message))).toMatchObject(
        Array.from({ length: 4 }, () => ({
            type: "GRAPH_CHANGED",
            payload: {},
        })),
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L144　無法靜態確認 [alias, country, key, place, region] 的值

```ts
(
        await prisma.concept.findMany({
            where: { name: { in: nameList } },
            orderBy: { name: "asc" },
        })
    ).map((item) => item.id)
```

- L169　無法靜態確認 response 的值

```ts
await send("/ontology/relationship", {
            conceptId,
            includeEquivalent,
        })
```

- L176　無法靜態確認 response 的值

```ts
await send("/ontology/resolver", {
            operation: "NEIGHBORS",
            conceptId,
        })
```

- L180　無法靜態確認 result 的值

```ts
resolverResponse.parse(await response.json())
```

- L185　無法靜態確認 original 的值

```ts
create(place, key, country)
```

- L189　無法靜態確認 aliasList 的值

```ts
await read(alias)
```

- L190　無法靜態確認 cursor 的值

```ts
await sseStream.getLatestId()
```

- L192　無法靜態確認 [first] 的值

```ts
await read(place)
```

- L202　無法靜態確認 activeList 的值

```ts
await read(place)
```

- L204　無法靜態確認 [active] 的值

```ts
activeList
```

- L226　無法靜態確認 [edited] 的值

```ts
await read(place)
```

- L248　無法靜態確認 root 的值

```ts
resolverResponse.parse(
        await (
            await send("/ontology/resolver", {
                operation: "ROOT",
                isolated: {},
                keyOnly: {},
            })
        ).json(),
    )
```

- L262　無法靜態確認 eventList 的值

```ts
await sseStream.readAfter(cursor ?? undefined)
```

- L14　無法靜態確認 { send, submit } 的值

```ts
useBackend()
```

<!-- sourceHash 23f1089b5d16ffc174c1726790d7d10c49dccbbd3652ee042f0a771d0d20c2ce -->

<a id="case-bad295d25ca8c883f2f18b630bb22d28015d21f093450c3f69f9da9f18b30a1f"></a>

## Concept VALUE deltas merge, edit and remove only the requested triples

待分析 · backend/test/e2e/ontology.spec.ts#L271 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "nameList",
    "line": 272,
    "value": [
      "A",
      "B",
      "C",
      "D",
      "E",
      "K",
      "L"
    ]
  },
  {
    "name": "path",
    "line": 296,
    "value": "/ontology/pair"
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
// L273
expect(
        (
            await submit(
                "/ontology/registry",
                nameList.map((name) => ({ name })),
            )
        ).status,
    ).toBe("SUCCESS")
// L284
expect(
        (
            await submit("/ontology/equivalence", {
                action: "add",
                itemList: [{ sourceId: b, targetId: e }],
            })
        ).status,
    ).toBe("SUCCESS")
// L305
expect(result.status).toBe("SUCCESS")
// L312
expect(statementList).toHaveLength(expectedList.length ? 1 : 0)
// L314
expect(
            statement?.valueList.map((item) => item.id).sort() ?? [],
        ).toEqual([...expectedList].sort())
// L324
expect(await checkValues(k, [b, c])).toBe(secondId)
// L329
expect(history.records.map((record) => record.get("id")).sort()).toEqual(
        [firstId, secondId].sort(),
    )
// L340
expect(result.data.statementList).toEqual([
            expect.objectContaining({
                statementId: secondId,
                participantList: expect.arrayContaining([
                    { conceptId: a, role: "SUBJECT" },
                    { conceptId: k, role: "KEY" },
                    { conceptId: b, role: "VALUE" },
                    { conceptId: c, role: "VALUE" },
                ]),
            }),
        ])
// L353
expect(
            (
                await submit(path, [
                    {
                        targetId: a,
                        pairList: [],
                        retireStatementId: secondId,
                        removeValueIdList,
                    },
                ])
            ).status,
        ).toBe("FAILED")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L281　無法靜態確認 [a, b, c, d, e, k, l] 的值

```ts
(
        await prisma.concept.findMany({ orderBy: { name: "asc" } })
    ).map((item) => item.id)
```

- L302　無法靜態確認 result 的值

```ts
await submit(path, [
            { targetId: a, pairList, retireStatementId, removeValueIdList },
        ])
```

- L308　無法靜態確認 response 的值

```ts
await send("/ontology/relationship", { conceptId: a })
```

- L309　無法靜態確認 statementList 的值

```ts
relationshipResponse
            .parse(await response.json())
            .statementList.filter((item) => item.keyConceptId === keyId)
```

- L313　無法靜態確認 [statement] 的值

```ts
statementList
```

- L320　無法靜態確認 firstId 的值

```ts
await checkValues(k, [b])
```

- L322　無法靜態確認 secondId 的值

```ts
await checkValues(k, [b, c])
```

- L325　無法靜態確認 history 的值

```ts
await driver.executeQuery(
        "MATCH (:Concept {id:$a})-[:WITH]->(s:Statement) RETURN s.id AS id",
        { a },
    )
```

- L333　無法靜態確認 response 的值

```ts
await send("/ontology/resolver", {
            operation: "NEIGHBORS",
            conceptId: id,
        })
```

- L337　無法靜態確認 result 的值

```ts
resolverResponse.parse(await response.json())
```

- L369　無法靜態確認 thirdId 的值

```ts
await checkValues(k, [b, c, d])
```

- L371　無法靜態確認 fourthId 的值

```ts
await checkValues(k, [b, d, e])
```

- L373　無法靜態確認 fifthId 的值

```ts
await checkValues(k, [b, e])
```

- L14　無法靜態確認 { send, submit } 的值

```ts
useBackend()
```
