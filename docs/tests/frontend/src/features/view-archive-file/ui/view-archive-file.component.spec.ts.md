# frontend/src/features/view-archive-file/ui/view-archive-file.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 4

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { ViewArchiveFileComponent } from "./view-archive-file.component"; // frontend/src/features/view-archive-file/ui/view-archive-file.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash de2111ed3c9f15d33478efcf4b1f7ffb5ce5398392cf562dd7f406176751e2f6 -->

<a id="case-e7d78b1a6d66b9e0c62e29532a731a2369d269ebf5ae4ec969a6821eb87eff12"></a>

## resets zoom, preview errors and download when the file changes

待分析 · frontend/src/features/view-archive-file/ui/view-archive-file.component.spec.ts#L18 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L5

### Mock 設定

```ts
// L6
vi.mock("@fancyapps/ui/dist/panzoom", () => ({
    Panzoom: () => ({
        init: () => ({
            on: vi.fn(),
            off: vi.fn(),
            destroy,
            getContainer: () => null,
            getContent: () => null,
        }),
    }),
}))
// L9
vi.fn()
// L10
vi.fn()
// L5
vi.hoisted(() => vi.fn())
// L5
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L29
expect(host.querySelector("a")?.getAttribute("href")).toBe(
        "/api/v1/download/a%2Fb",
    )
// L33
expect(image?.getAttribute("src")).toBe("/api/v1/raw/a%2Fb")
// L38
expect(host.querySelector("feature-archive-minimap")).toBeTruthy()
// L41
expect(destroy).toHaveBeenCalledOnce()
// L42
expect(host.querySelector("feature-archive-minimap")).toBeNull()
// L45
expect(host.textContent).toContain("此檔案無法作為圖片預覽")
// L47
expect(host.querySelector("img")?.getAttribute("src")).toBe(
        "/api/v1/raw/another",
    )
// L51
expect(host.querySelector("a")).toBeNull()
// L52
expect(host.textContent).toContain("此 Archive 尚無檔案")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L19　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ViewArchiveFileComponent)
```

- L20　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L32　無法靜態確認 image 的值

```ts
host.querySelector("img")
```

- L5　無法靜態確認 destroy 的值

```ts
vi.hoisted(() => vi.fn())
```
