# frontend/src/features/edit-equivalence/ui/edit-equivalence.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 7

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { buildStar } from "../mutation/equivalence.mutation"; // frontend/src/features/edit-equivalence/mutation/equivalence.mutation.ts
import { EditEquivalenceComponent } from "./edit-equivalence.component"; // frontend/src/features/edit-equivalence/ui/edit-equivalence.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 8a4d34fd25a79e576bc6a9a3fe04497cebd0c7303f80a6c5a8d7e9406a398002 -->

<a id="case-a4ba11b5a6eca6fc6305934dd83ca9ab6a3f188ab309a2b86f7b55a3893866dd"></a>

## creates a stable star without a clique

待分析 · frontend/src/features/edit-equivalence/ui/edit-equivalence.component.spec.ts#L8 列 1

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
// L9
expect(buildStar(["c", "b", "a", "b"])).toEqual([
        { sourceId: "a", targetId: "b" },
        { sourceId: "a", targetId: "c" },
    ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

無已知解析警告

<!-- sourceHash c7705de71c2f7136e7f8f31cdc457995dbba0325e9f702b9e50da21460f17cbe -->

<a id="case-45d614d3ae13b6dcc64753a2059f07bdae09346267034af7644c389de83c5e88"></a>

## previews a merge and only offers direct removal

待分析 · frontend/src/features/edit-equivalence/ui/edit-equivalence.component.spec.ts#L15 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L17
vi.fn().mockResolvedValue({})
// L17
vi.fn()
// L18
vi.spyOn(window, "confirm").mockReturnValue(true)
// L18
vi.spyOn(window, "confirm")
// L74
preview.mockRestore()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L52
expect(submit).toHaveBeenCalledWith({
            action: "add",
            itemList: [{ sourceId: "a", targetId: "z" }],
        })
// L57
expect(preview).toHaveBeenCalledWith(expect.stringContaining("Beta"))
// L61
expect(host.textContent).toContain("Gamma")
// L66
expect(buttonList.length).toBe(1)
// L69
expect(submit).toHaveBeenCalledWith({
            action: "remove",
            itemList: [{ sourceId: "a", targetId: "b" }],
        })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L16　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L17　無法靜態確認 submit 的值

```ts
vi.fn().mockResolvedValue({})
```

- L18　無法靜態確認 preview 的值

```ts
vi.spyOn(window, "confirm").mockReturnValue(true)
```

- L19　無法靜態確認 api 的值

```ts
{
        postApiV1OntologyEquivalence: submit,
        getApiV1OntologyEquivalence: async ({
            conceptId,
        }: {
            conceptId: string;
        }) => ({
            conceptId,
            groupId: "group",
            memberList: [
                { id: "b", direct: true, name: "Beta" },
                { id: "c", direct: false, name: "Gamma" },
            ],
        }),
    }
```

- L40　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(EditEquivalenceComponent)
```

- L41　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L63　無法靜態確認 buttonList 的值

```ts
host.querySelectorAll<HTMLButtonElement>(
        'button[aria-label^="解除"]',
    )
```
