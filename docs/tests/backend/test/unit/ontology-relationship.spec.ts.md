# backend/test/unit/ontology-relationship.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 2

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { expect, test } from "vitest";
import { RelationshipSchema } from "#app/modules/ontology/ontology-relationship/api/schema.js"; // backend/src/modules/ontology/ontology-relationship/api/schema.ts
import { cypherQuery } from "#app/modules/ontology/ontology-relationship/core/cypher.js"; // backend/src/modules/ontology/ontology-relationship/core/cypher.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash df17058bf5525c6b0c8e54f4ed2304192cb6229de1fb8b3772ea8348102ffd56 -->

<a id="case-ea847cbd23a2d7d5b14b675d7d89143d5b25a604a53c29fa34ec3151a4159410"></a>

## projects Neo4j relationship properties under the Archive relationship schema key

待分析 · backend/test/unit/ontology-relationship.spec.ts#L6 列 1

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
// L16
expect(relationship.propertyMap).toEqual({ weight: 1 })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L7　無法靜態確認 field 的值

```ts
cypherQuery.match(/(\w+):\s*properties\(relationship\)/)?.[1]
```

- L9　無法靜態確認 relationship 的值

```ts
RelationshipSchema.parse({
        id: "edge",
        type: "HAS_CONCEPT",
        source: { entityType: "ARCHIVE", id: "a" },
        target: { entityType: "CONCEPT", id: "c" },
        [field]: { weight: 1 },
    })
```
