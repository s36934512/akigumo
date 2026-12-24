# backend/test/integration/statistics.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 2

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { expect, test } from "vitest";
import { prisma } from "#app/infrastructure/database/prisma.js"; // backend/src/infrastructure/database/prisma.ts
import { StatisticsOverviewSchema } from "#app/modules/statistics/statistics-overview/api/schema.js"; // backend/src/modules/statistics/statistics-overview/api/schema.ts
import { queryStatisticsOverview } from "#app/modules/statistics/statistics-overview/core/service.js"; // backend/src/modules/statistics/statistics-overview/core/service.ts
setupFiles // backend/test/support/services.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 7e69931505bf70a779c105d58dfbfa24b5c5915a42c96cfb7f663b2dfea610d4 -->

<a id="case-6d83261d4dd89ac1d155df61b9fb01c39b1743129e408b5cfb9885e81bd53721"></a>

## empty overview has no groups and a decimal zero size

待分析 · backend/test/integration/statistics.spec.ts#L7 列 1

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
// L8
expect(
        StatisticsOverviewSchema.parse(await queryStatisticsOverview()),
    ).toEqual({
        archive: { total: 0, deleted: 0, byType: [], byStatus: [] },
        file: { total: 0, deleted: 0, totalSize: "0", byMimeType: [] },
        concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告

<!-- sourceHash b03fa03812bb0db82e7b5a4a1dbd26452da2e2610cf40677e2aadeb445e2a649 -->

<a id="case-4811b91dd74431cb3bf30251c42666bea64a8f49af8d8ca53bcf97ce22ac7174"></a>

## groups active records only, keeping null MIME, exact bytes and independent deletion totals

待分析 · backend/test/integration/statistics.spec.ts#L16 列 1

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
// L42
expect(result.archive).toEqual({
        total: 1,
        deleted: 1,
        byType: [{ type: "WORK", count: 1 }],
        byStatus: [{ status: "DRAFT", count: 1 }],
    })
// L48
expect(result.file).toEqual({
        total: 3,
        deleted: 1,
        totalSize: "9007199254740995",
        byMimeType: expect.arrayContaining([
            { mimeType: "image/png", count: 2, size: "9007199254740995" },
            { mimeType: null, count: 1, size: "0" },
        ]),
    })
// L57
expect(result.file.byMimeType).toHaveLength(2)
// L58
expect(result.concept).toEqual({
        total: 2,
        deleted: 1,
        verified: 1,
        unverified: 1,
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L17　無法靜態確認 deletedAt 的值

```ts
new Date()
```

- L39　無法靜態確認 result 的值

```ts
StatisticsOverviewSchema.parse(
        await queryStatisticsOverview(),
    )
```
