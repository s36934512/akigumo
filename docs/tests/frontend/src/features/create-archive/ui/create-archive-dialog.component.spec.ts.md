# frontend/src/features/create-archive/ui/create-archive-dialog.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 18

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import type { PostApiV1ArchiveQueryBody } from "#app/shared/api/model"; // frontend/src/shared/api/model/index.ts
import { CreateArchiveDialogComponent } from "./create-archive-dialog.component"; // frontend/src/features/create-archive/ui/create-archive-dialog.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 5d650d4def964f8dd472bc42d16e1b4322cc75e97cb56ce876787ff0b0b1db1a -->

<a id="case-986c04de7bf0378242f9fa42a06759c0d55fd89b9e8c28f2b11b58bf20eed025"></a>

## clears obsolete parents on type change and submits only eligible parents with a trimmed name

待分析 · frontend/src/features/create-archive/ui/create-archive-dialog.component.spec.ts#L95 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "parentIdMap",
    "line": 10,
    "value": {
      "COLLECTION": "00000000-0000-4000-8000-000000000001",
      "SERIES": "00000000-0000-4000-8000-000000000002",
      "WORK": "00000000-0000-4000-8000-000000000003"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L51、L10、L16

### Mock 設定

```ts
// L52
vi.fn()
// L53
vi.fn()
// L54
vi.fn().mockResolvedValue({})
// L54
vi.fn()
// L55
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createParentPage(
            query.scope.type === "ROOT" ? ["COLLECTION", "SERIES", "WORK"] : [],
        ),
    )
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L99
expect(series.disabled).toBe(true)
// L100
expect(work.disabled).toBe(true)
// L103
expect(fixture.componentInstance.parentList()).toHaveLength(1)
// L110
expect(collection.checked).toBe(false)
// L111
expect(series.disabled).toBe(false)
// L112
expect(work.disabled).toBe(true)
// L118
expect(create).not.toHaveBeenCalled()
// L123
expect(saved).toHaveBeenCalledOnce()
// L124
expect(close).toHaveBeenCalledOnce()
// L125
expect(create).toHaveBeenCalledExactlyOnceWith({
        name: "Book",
        type: "WORK",
        parentList: [{ type: "ARCHIVE", archiveId: parentIdMap["SERIES"] }],
    })
// L90
expect(getOptions()).toHaveLength(3)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L97　無法靜態確認 { fixture, host, getOptions, create, saved, close, click } 的值

```ts
await renderCreateDialog()
```

- L98　無法靜態確認 [collection, series, work] 的值

```ts
getOptions()
```

- L105　無法靜態確認 type 的值

```ts
host.querySelector("select")
```

- L52　無法靜態確認 close 的值

```ts
vi.fn()
```

- L53　無法靜態確認 saved 的值

```ts
vi.fn()
```

- L54　無法靜態確認 create 的值

```ts
vi.fn().mockResolvedValue({})
```

- L55　無法靜態確認 request 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createParentPage(
            query.scope.type === "ROOT" ? ["COLLECTION", "SERIES", "WORK"] : [],
        ),
    )
```

- L73　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(CreateArchiveDialogComponent)
```

- L75　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L81　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) => item.textContent?.trim() === label,
        )
```

<!-- sourceHash 2cff11eee1e35f3d66e22e4f84ec7a96ca1a00fcd16f56b689c7a8ac2a791f10 -->

<a id="case-fe03f5891209dfd08b1f71e11974e4dadb42b6a6ea1c6caba6a36dab30418514"></a>

## preserves a checked parent when browsing into an empty child list and back to root

待分析 · frontend/src/features/create-archive/ui/create-archive-dialog.component.spec.ts#L132 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "parentIdMap",
    "line": 10,
    "value": {
      "COLLECTION": "00000000-0000-4000-8000-000000000001",
      "SERIES": "00000000-0000-4000-8000-000000000002",
      "WORK": "00000000-0000-4000-8000-000000000003"
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L51、L10、L16

### Mock 設定

```ts
// L52
vi.fn()
// L53
vi.fn()
// L54
vi.fn().mockResolvedValue({})
// L54
vi.fn()
// L55
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createParentPage(
            query.scope.type === "ROOT" ? ["COLLECTION", "SERIES", "WORK"] : [],
        ),
    )
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L139
expect(host.textContent).toContain("此處沒有 Archive")
// L141
expect(request.mock.calls.at(-1)?.[0].query.scope).toEqual({
        type: "PARENT",
        parentId: parentIdMap["COLLECTION"],
    })
// L149
expect(getOptions()[0]?.checked).toBe(true)
// L151
expect(fixture.componentInstance.scope()).toEqual({ type: "ROOT" })
// L152
expect(fixture.componentInstance.scopeStack()).toEqual([])
// L90
expect(getOptions()).toHaveLength(3)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L134　無法靜態確認 { fixture, host, request, getOptions, click } 的值

```ts
await renderCreateDialog()
```

- L52　無法靜態確認 close 的值

```ts
vi.fn()
```

- L53　無法靜態確認 saved 的值

```ts
vi.fn()
```

- L54　無法靜態確認 create 的值

```ts
vi.fn().mockResolvedValue({})
```

- L55　無法靜態確認 request 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createParentPage(
            query.scope.type === "ROOT" ? ["COLLECTION", "SERIES", "WORK"] : [],
        ),
    )
```

- L73　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(CreateArchiveDialogComponent)
```

- L75　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L81　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) => item.textContent?.trim() === label,
        )
```
