# backend/test/unit/concept-pair.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　4 / 0 / 4 / 0 / 16

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { randomUUID } from "node:crypto";
import { expect, test } from "vitest";
import { RequestSchema as archiveRequest } from "#app/modules/archive/archive-concept-pair/api/schema.js"; // backend/src/modules/archive/archive-concept-pair/api/schema.ts
import { prepareArchiveConceptPair } from "#app/modules/archive/archive-concept-pair/core/preparation.js"; // backend/src/modules/archive/archive-concept-pair/core/preparation.ts
import { RequestSchema as conceptRequest } from "#app/modules/ontology/ontology-pair/api/schema.js"; // backend/src/modules/ontology/ontology-pair/api/schema.ts
import { prepareConceptPair } from "#app/modules/ontology/ontology-pair/core/preparation.js"; // backend/src/modules/ontology/ontology-pair/core/preparation.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 72e6bc6a1beae3371126be50d2c5ae200a6ef29968c775df9e184e0ff74a910c -->

<a id="case-cb84cf6e718563267fcbebf5e5a2095408f289b90e08ca93933dfc83fff800b8"></a>

## Concept removal requires explicit value IDs and a statement version for targeted changes

待分析 · backend/test/unit/concept-pair.spec.ts#L18 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "retireStatementId",
    "line": 21,
    "value": "12-0-0"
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
// L33
expect(conceptRequest.safeParse([{ ...task, ...change }]).success).toBe(
            false,
        )
// L37
expect(prepareConceptPair(conceptRequest.parse([task]))).toEqual({
        conceptPool: [],
        pairAssociationList: [
            {
                targetId,
                retireStatementId,
                removeValueIdList,
                conceptPairList: [],
            },
        ],
    })
// L48
expect(archiveRequest.parse([task])[0]).not.toHaveProperty(
        "removeValueIdList",
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L19　無法靜態確認 targetId 的值

```ts
randomUUID()
```

- L20　無法靜態確認 removeValueIdList 的值

```ts
[randomUUID(), randomUUID()]
```

- L22　無法靜態確認 task 的值

```ts
{
        targetId,
        pairList: [],
        retireStatementId,
        removeValueIdList,
    }
```

<!-- sourceHash d96a87d1dd5f40e3faef90adcc33cfc9354d0e6c21d7cfdecf3e4ed77f336127 -->

<a id="case-b3b00a89e3836adf64be289b4e4699f130a1c37fece43d2f8c311d6d5f10c7b7"></a>

## $kind pairs reuse a key and value across targets and preserve existing identities

待分析 · backend/test/unit/concept-pair.spec.ts#L53 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "key",
    "line": 59,
    "value": {
      "name": "Season"
    }
  },
  {
    "name": "value",
    "line": 60,
    "value": {
      "name": "Autumn",
      "metadata": {
        "rank": 1
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L77
expect(result.conceptPool).toHaveLength(2)
// L80
expect(new Set([keyId, valueId, existing]).size).toBe(3)
// L81
expect(result.pairAssociationList).toEqual([
            {
                targetId: first,
                conceptPairList: [
                    {
                        keyConceptId: keyId,
                        valueConceptIdList: [valueId, existing],
                    },
                ],
            },
            {
                targetId: second,
                conceptPairList: [
                    { keyConceptId: keyId, valueConceptIdList: [valueId] },
                    { keyConceptId: existing, valueConceptIdList: [valueId] },
                ],
            },
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L53　無法靜態確認 參數表 的值

```ts
targetList
```

- L56　無法靜態確認 first 的值

```ts
randomUUID()
```

- L57　無法靜態確認 second 的值

```ts
randomUUID()
```

- L58　無法靜態確認 existing 的值

```ts
randomUUID()
```

- L61　無法靜態確認 input 的值

```ts
schema.parse([
            {
                targetId: first,
                pairList: [
                    { statement: key, value: [value, { id: existing }] },
                ],
            },
            {
                targetId: second,
                pairList: [
                    { statement: key, value: [value] },
                    { statement: { id: existing }, value: [value] },
                ],
            },
        ])
```

- L76　無法靜態確認 result 的值

```ts
prepare(input)
```

- L78　無法靜態確認 keyId 的值

```ts
result.conceptPool.find((c) => c.name === "Season")!.id
```

- L79　無法靜態確認 valueId 的值

```ts
result.conceptPool.find((c) => c.name === "Autumn")!.id
```

- L9　無法靜態確認 targetList 的值

```ts
[
    {
        kind: "Archive",
        schema: archiveRequest,
        prepare: prepareArchiveConceptPair,
    },
    { kind: "Concept", schema: conceptRequest, prepare: prepareConceptPair },
]
```

<!-- sourceHash 9cd15107b3177ee346ee9a7ac65e8ec890859eee2ce60818fb3912afa09bcc87 -->

<a id="case-bc0670110f44b12fbea73255e06aa673b0afd014b6925e568f8d98e9866dc83b"></a>

## $kind pairs reject empty values and ambiguous or blank statement keys

待分析 · backend/test/unit/concept-pair.spec.ts#L101 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L112
expect(
                schema.safeParse([{ targetId: randomUUID(), pairList: [pair] }])
                    .success,
            ).toBe(false)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L101　無法靜態確認 參數表 的值

```ts
targetList
```

- L9　無法靜態確認 targetList 的值

```ts
[
    {
        kind: "Archive",
        schema: archiveRequest,
        prepare: prepareArchiveConceptPair,
    },
    { kind: "Concept", schema: conceptRequest, prepare: prepareConceptPair },
]
```

<!-- sourceHash 352227b1a2e8172c1c85a40240dbee0cf459f7a3df0c95e3630bc164c5593cd7 -->

<a id="case-f190185e2bf87769a40aad6c885691e5bbe70a4fa4067846e664b8b2ac4467fc"></a>

## $kind empty batch cannot create a phantom statement

待分析 · backend/test/unit/concept-pair.spec.ts#L118 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L121
expect(prepare([])).toEqual({
            conceptPool: [],
            pairAssociationList: [],
        })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L118　無法靜態確認 參數表 的值

```ts
targetList
```

- L9　無法靜態確認 targetList 的值

```ts
[
    {
        kind: "Archive",
        schema: archiveRequest,
        prepare: prepareArchiveConceptPair,
    },
    { kind: "Concept", schema: conceptRequest, prepare: prepareConceptPair },
]
```
