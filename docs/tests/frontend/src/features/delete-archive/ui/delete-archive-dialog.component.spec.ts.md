# frontend/src/features/delete-archive/ui/delete-archive-dialog.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 16

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { MessageService } from "@openng/optimus-ui/api";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { archiveQueryKey } from "#app/entities/archive"; // frontend/src/entities/archive/index.ts
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { DeleteArchiveDialogComponent } from "./delete-archive-dialog.component"; // frontend/src/features/delete-archive/ui/delete-archive-dialog.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 15da4b18228c89716ee95fcad9f8a5d9a70953b033344f0d789fe907812651aa -->

<a id="case-21bb04115b248806a2a3618ecc2e3da11b931b2306159402c1f9c617daea90cd"></a>

## prevents empty deletion and lets the user cancel without submitting

待分析 · frontend/src/features/delete-archive/ui/delete-archive-dialog.component.spec.ts#L37 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L11

### Mock 設定

```ts
// L12
vi.fn()
// L13
vi.fn()
// L14
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L39
expect(confirm.disabled).toBe(true)
// L42
expect(remove).not.toHaveBeenCalled()
// L43
expect(close).toHaveBeenCalledExactlyOnceWith()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L38　無法靜態確認 { close, remove, confirm, cancel } 的值

```ts
renderDialog([])
```

- L12　無法靜態確認 close 的值

```ts
vi.fn()
```

- L13　無法靜態確認 add 的值

```ts
vi.fn()
```

- L14　無法靜態確認 remove 的值

```ts
vi.fn()
```

- L15　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L28　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(DeleteArchiveDialogComponent)
```

- L32　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L33　無法靜態確認 [cancel, confirm] 的值

```ts
host.querySelectorAll("button")
```

<!-- sourceHash b8e557f00d318d688459d4d9cf1117508c910145e8e1e1a33ffbf93b0aaa9bd7 -->

<a id="case-5eb767206a60519083de22e067b0b4c13c7b8a8fc35faaabb20768eb862a6493"></a>

## locks a pending batch, keeps the dialog on failure and invalidates only after retry succeeds

待分析 · frontend/src/features/delete-archive/ui/delete-archive-dialog.component.spec.ts#L46 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L11

### Mock 設定

```ts
// L50
remove
        .mockReturnValueOnce(
            new Promise((_, reject) => {
                fail = reject;
            }),
        )
        .mockResolvedValueOnce({})
// L50
remove
        .mockReturnValueOnce(
            new Promise((_, reject) => {
                fail = reject;
            }),
        )
// L12
vi.fn()
// L13
vi.fn()
// L14
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L60
expect(cancel.disabled && confirm.disabled).toBe(true)
// L61
expect(remove).toHaveBeenCalledOnce()
// L64
expect(remove).toHaveBeenCalledExactlyOnceWith({
        parent: { type: "ROOT" },
        archiveIdList: ["a", "b"],
    })
// L72
expect(add).toHaveBeenCalledWith(
            expect.objectContaining({ severity: "error" }),
        )
// L75
expect(confirm.disabled).toBe(false)
// L77
expect(close).not.toHaveBeenCalled()
// L78
expect(client.getQueryState(archiveQueryKey)?.isInvalidated).toBe(false)
// L82
expect(close).toHaveBeenCalledExactlyOnceWith({ deleted: true })
// L84
expect(remove).toHaveBeenCalledTimes(2)
// L85
expect(client.getQueryState(archiveQueryKey)?.isInvalidated).toBe(true)
// L86
expect(add).toHaveBeenLastCalledWith(
        expect.objectContaining({
            severity: "success",
            detail: expect.stringContaining("2 筆"),
        }),
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L48　無法靜態確認 { fixture, client, remove, add, close, cancel, confirm } 的值

```ts
renderDialog(["a", "b"])
```

- L12　無法靜態確認 close 的值

```ts
vi.fn()
```

- L13　無法靜態確認 add 的值

```ts
vi.fn()
```

- L14　無法靜態確認 remove 的值

```ts
vi.fn()
```

- L15　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L28　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(DeleteArchiveDialogComponent)
```

- L32　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L33　無法靜態確認 [cancel, confirm] 的值

```ts
host.querySelectorAll("button")
```
