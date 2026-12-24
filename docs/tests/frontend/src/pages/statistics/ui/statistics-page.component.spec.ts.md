# frontend/src/pages/statistics/ui/statistics-page.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 18

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　StatisticsPageComponent、StatisticsPageComponent › Archive type distribution

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import type { GetApiV1StatisticsOverview200 } from "#app/shared/api/model"; // frontend/src/shared/api/model/index.ts
import { StatisticsPageComponent } from "./statistics-page.component"; // frontend/src/pages/statistics/ui/statistics-page.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 95c78a4b7c89f86a138bf89e994d152c05780e6b71b68c9e20f3fdda5c32d61a -->

<a id="case-1c1986010bb7defdc91aadcd80a8a355d083e48175f12a990bb611db4b5b9040"></a>

## StatisticsPageComponent › formats the combined size under File total capacity

待分析 · frontend/src/pages/statistics/ui/statistics-page.component.spec.ts#L68 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L10、L55

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L71
expect(getMetric(host, "File", "總容量")).toBe("1.5 KB")
// L49
expect(fixture.componentInstance.overview.isSuccess()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L69　無法靜態確認 host 的值

```ts
await renderStatistics()
```

- L18　無法靜態確認 overview 的值

```ts
{
        archive,
        file: {
            total: 2,
            deleted: 0,
            totalSize: "1536",
            byMimeType: [
                { mimeType: "image/png", count: 1, size: "1024" },
                { mimeType: "image/jpeg", count: 1, size: "512" },
            ],
        },
        concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
    } satisfies GetApiV1StatisticsOverview200
```

- L45　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(StatisticsPageComponent)
```

- L46　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L56　無法靜態確認 section 的值

```ts
Array.from(host.querySelectorAll("h2"))
        .find((item) => item.textContent?.trim() === heading)
        ?.closest("section")
```

- L60　無法靜態確認 value 的值

```ts
Array.from(section.querySelectorAll("p, span")).find(
        (item) => item.textContent?.trim() === label,
    )?.nextElementSibling
```

<!-- sourceHash df41bf8c3e1ad623077ca358b2fade7d13b7bcc499571fc5954484809f4686b1 -->

<a id="case-631b3c713714305ac6380bbc9c4c361e095543a59f2b54ea6da01162af07c911"></a>

## StatisticsPageComponent › Archive type distribution › shows zero percent for WORK when there are no archives

待分析 · frontend/src/pages/statistics/ui/statistics-page.component.spec.ts#L75 列 9

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L10、L55

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L83
expect(getMetric(host, "Archive 類型分布", "WORK")).toBe("0 (0%)")
// L49
expect(fixture.componentInstance.overview.isSuccess()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L76　無法靜態確認 host 的值

```ts
await renderStatistics({
                total: 0,
                deleted: 0,
                byType: [{ type: "WORK", count: 0 }],
                byStatus: [],
            })
```

- L18　無法靜態確認 overview 的值

```ts
{
        archive,
        file: {
            total: 2,
            deleted: 0,
            totalSize: "1536",
            byMimeType: [
                { mimeType: "image/png", count: 1, size: "1024" },
                { mimeType: "image/jpeg", count: 1, size: "512" },
            ],
        },
        concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
    } satisfies GetApiV1StatisticsOverview200
```

- L45　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(StatisticsPageComponent)
```

- L46　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L56　無法靜態確認 section 的值

```ts
Array.from(host.querySelectorAll("h2"))
        .find((item) => item.textContent?.trim() === heading)
        ?.closest("section")
```

- L60　無法靜態確認 value 的值

```ts
Array.from(section.querySelectorAll("p, span")).find(
        (item) => item.textContent?.trim() === label,
    )?.nextElementSibling
```

<!-- sourceHash 7d74acba82af9f99a03ecd8281bdfe4295e53b866cfa6d94613c5f18498f5acb -->

<a id="case-74f044708c81e30b582cf77472efb2610c89552e33108441c82cfadad988a34e"></a>

## StatisticsPageComponent › Archive type distribution › rounds each type's share of the archive total and keeps it with the correct label

待分析 · frontend/src/pages/statistics/ui/statistics-page.component.spec.ts#L86 列 9

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L10、L55

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L97
expect(getMetric(host, "Archive 類型分布", "WORK")).toBe("1 (33%)")
// L98
expect(getMetric(host, "Archive 類型分布", "SERIES")).toBe(
                "2 (67%)",
            )
// L49
expect(fixture.componentInstance.overview.isSuccess()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L87　無法靜態確認 host 的值

```ts
await renderStatistics({
                total: 3,
                deleted: 0,
                byType: [
                    { type: "SERIES", count: 2 },
                    { type: "WORK", count: 1 },
                ],
                byStatus: [],
            })
```

- L18　無法靜態確認 overview 的值

```ts
{
        archive,
        file: {
            total: 2,
            deleted: 0,
            totalSize: "1536",
            byMimeType: [
                { mimeType: "image/png", count: 1, size: "1024" },
                { mimeType: "image/jpeg", count: 1, size: "512" },
            ],
        },
        concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
    } satisfies GetApiV1StatisticsOverview200
```

- L45　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(StatisticsPageComponent)
```

- L46　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L56　無法靜態確認 section 的值

```ts
Array.from(host.querySelectorAll("h2"))
        .find((item) => item.textContent?.trim() === heading)
        ?.closest("section")
```

- L60　無法靜態確認 value 的值

```ts
Array.from(section.querySelectorAll("p, span")).find(
        (item) => item.textContent?.trim() === label,
    )?.nextElementSibling
```
