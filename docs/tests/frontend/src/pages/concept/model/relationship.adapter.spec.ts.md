# frontend/src/pages/concept/model/relationship.adapter.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 7

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import {
    mapResolverToElements,
    toRelationshipElements,
} from "./relationship.adapter"; // frontend/src/pages/concept/model/relationship.adapter.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 089d604638c2395c73ce588648f82600fdaca32072568d7ae581b4d0ac8d85cf -->

<a id="case-d954d83da4812170b94466e44c3ffb8158438789d0f03791cb90fd61578741a5"></a>

## keeps entity namespaces, direct orientation, properties and statement values separate

待分析 · frontend/src/pages/concept/model/relationship.adapter.spec.ts#L6 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archive",
    "line": 7,
    "value": {
      "id": "same",
      "entityType": "ARCHIVE"
    }
  },
  {
    "name": "concept",
    "line": 8,
    "value": {
      "id": "same",
      "entityType": "CONCEPT"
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
// L34
expect(graph.nodes).toHaveLength(3)
// L35
expect(graph.edges.map((edge) => edge.data)).toEqual([
        expect.objectContaining({
            source: "ARCHIVE:same",
            target: "CONCEPT:same",
            label: "author",
            edgeType: "STATEMENT",
        }),
        expect.objectContaining({
            source: "ARCHIVE:same",
            target: "CONCEPT:same",
            properties: { weight: 3 },
            edgeType: "DIRECT",
        }),
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L9　無法靜態確認 graph 的值

```ts
toRelationshipElements({
        conceptList: [
            { id: "same", name: "value", metadata: { id: "other" } },
            { id: "key", name: "author" },
        ],
        archiveList: [{ id: "same", name: "archive" }],
        relationshipList: [
            {
                id: "r",
                type: "HAS_CONCEPT",
                source: archive,
                target: concept,
                propertyMap: { weight: 3 },
            },
        ],
        statementList: [
            {
                id: "s",
                subject: archive,
                type: "tag",
                keyConceptId: "key",
                valueList: [concept],
            },
        ],
    })
```

<!-- sourceHash d141bdf9d710c1546af261560998d2868a61d48f1025b5bdbd4cb2be2ad802a8 -->

<a id="case-92c7d5cf51a325c321d697e96da0fe528683bc4244b1529fa3d7828aba875d6e"></a>

## keeps a directed edge for every VALUE of the same key in both graph views

待分析 · frontend/src/pages/concept/model/relationship.adapter.spec.ts#L51 列 1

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
// L88
expect(compact.edges).toHaveLength(3)
// L89
expect(graph.edges).toHaveLength(5)
// L92
expect(
            compact.edges.find((edge) => edge.data.target === target)?.data,
        ).toMatchObject({ source: "CONCEPT:a", label: "k", keyConceptId: "k" })
// L95
expect(
            graph.edges.find((edge) => edge.data.target === target)?.data,
        ).toMatchObject({ source: "STATEMENT:s", label: "VALUE" })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L52　無法靜態確認 conceptList 的值

```ts
["a", "k", "b", "c", "d"].map((id) => ({
        id,
        name: id,
    }))
```

- L56　無法靜態確認 valueList 的值

```ts
["b", "c", "d"].map((id) => ({
        id,
        entityType: "CONCEPT" as const,
    }))
```

- L60　無法靜態確認 compact 的值

```ts
toRelationshipElements({
        conceptList,
        archiveList: [],
        relationshipList: [],
        statementList: [
            {
                id: "s",
                type: "old",
                subject: { id: "a", entityType: "CONCEPT" },
                keyConceptId: "k",
                valueList,
            },
        ],
    })
```

- L74　無法靜態確認 graph 的值

```ts
mapResolverToElements(conceptList, [
        {
            statementId: "s",
            statementType: "old",
            participantList: [
                { conceptId: "a", role: "SUBJECT" },
                { conceptId: "k", role: "KEY" },
                ...valueList.map(({ id }) => ({
                    conceptId: id,
                    role: "VALUE" as const,
                })),
            ],
        },
    ])
```

- L91　無法靜態確認 target 的值

```ts
`CONCEPT:${id}`
```

<!-- sourceHash 4e7db882cb4c77f216171adf1ca6dcddca32968b705c5c2696d8589e843981ba -->

<a id="case-43acb34e7215b97fc23cb17d132541e08e577ffe1b5a623113725bbb3b83c703"></a>

## deduplicates resolver pages without collapsing distinct participant roles

待分析 · frontend/src/pages/concept/model/relationship.adapter.spec.ts#L101 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "concept",
    "line": 102,
    "value": {
      "id": "1",
      "name": "concept"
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
// L117
expect(graph.nodes).toHaveLength(2)
// L118
expect(graph.nodes[1].data).toMatchObject({
        name: "concept",
        keyConceptId: "1",
    })
// L122
expect(
        graph.edges.map((edge) => [edge.data.source, edge.data.target]),
    ).toEqual([
        ["CONCEPT:1", "STATEMENT:1"],
        ["STATEMENT:1", "CONCEPT:1"],
        ["STATEMENT:1", "CONCEPT:1"],
    ])
// L129
expect(graph.edges.map((edge) => edge.data["label"])).toEqual([
        "SUBJECT",
        "VALUE",
        "KEY",
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L103　無法靜態確認 graph 的值

```ts
mapResolverToElements(
        [concept, concept],
        [
            {
                statementId: "1",
                statementType: "tag",
                participantList: [
                    { conceptId: "1", role: "SUBJECT" },
                    { conceptId: "1", role: "VALUE" },
                    { conceptId: "1", role: "KEY" },
                ],
            },
        ],
    )
```
