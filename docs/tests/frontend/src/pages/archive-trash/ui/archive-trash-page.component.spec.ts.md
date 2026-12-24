# frontend/src/pages/archive-trash/ui/archive-trash-page.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 12

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideRouter, Router } from "@angular/router";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail"; // frontend/src/widgets/archive-detail/index.ts
import {
    ArchiveDeletionDetailPanelComponent,
    ArchiveTrashComponent,
} from "#app/widgets/archive-trash"; // frontend/src/widgets/archive-trash/index.ts
import { ArchiveTrashPageComponent } from "./archive-trash-page.component"; // frontend/src/pages/archive-trash/ui/archive-trash-page.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash e551ef7c0bb35cae48b80b58a7277a1e2eccd85a63f05ed88443f9e45eb98688 -->

<a id="case-9c6558e3d64294dab5bc90780ab86761e09e5635d0b589bc38d56eea7f87a7ea"></a>

## shows one detail at a time, closes a restored deletion and opens the archive route

待分析 · frontend/src/pages/archive-trash/ui/archive-trash-page.component.spec.ts#L53 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L15

### Mock 設定

```ts
// L55
vi
        .spyOn(TestBed.inject(Router), "navigate")
        .mockResolvedValue(true)
// L55
vi
        .spyOn(TestBed.inject(Router), "navigate")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L63
expect(archive.archiveId()).toBe("a")
// L64
expect(archive.allowDeleted()).toBe(true)
// L67
expect(host.querySelector("widget-archive-detail-panel")).toBeNull()
// L71
expect(deletion.deletionId()).toBe("d")
// L74
expect(host.querySelector("shared-detail-panel")).toBeNull()
// L76
expect(navigate).toHaveBeenCalledWith(["/archive", "a"])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L54　無法靜態確認 { fixture, trash, host } 的值

```ts
renderTrashPage()
```

- L55　無法靜態確認 navigate 的值

```ts
vi
        .spyOn(TestBed.inject(Router), "navigate")
        .mockResolvedValue(true)
```

- L60　無法靜態確認 archive 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveDetailPanelComponent))
        .injector.get(ArchiveDetailPanelComponent)
```

- L68　無法靜態確認 deletion 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveDeletionDetailPanelComponent))
        .injector.get(ArchiveDeletionDetailPanelComponent)
```

- L44　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveTrashPageComponent)
```

- L46　無法靜態確認 trash 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveTrashComponent))
        .injector.get(ArchiveTrashComponent)
```

- L49　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

<!-- sourceHash e6eb92f13ec50248e836b2ba91290c40c46d8a31943db280e10f657ebdbfe3eb -->

<a id="case-0da953f8b940692c58d9ab03210a3eb34301dc6859a7acf4b906cf07222e1e12"></a>

## keeps the projected deletion visible when switching panel modes

待分析 · frontend/src/pages/archive-trash/ui/archive-trash-page.component.spec.ts#L79 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L15

### Mock 設定

未靜態辨識

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L87
expect(button).toBeTruthy()
// L94
expect(
            document.querySelector("widget-archive-deletion-detail-panel")
                ?.textContent,
        ).toContain("selected-record")
// L98
expect(host.querySelector("shared-detail-panel aside")).toBeNull()
// L101
expect(
        host.querySelector("shared-detail-panel aside")?.textContent,
    ).toContain("selected-record")
// L104
expect(
        document.querySelectorAll("widget-archive-deletion-detail-panel"),
    ).toHaveLength(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L80　無法靜態確認 { fixture, trash, host } 的值

```ts
renderTrashPage()
```

- L84　無法靜態確認 button 的值

```ts
Array.from(document.querySelectorAll("button")).find(
            (item) => item.textContent?.trim() === label,
        )
```

- L44　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveTrashPageComponent)
```

- L46　無法靜態確認 trash 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveTrashComponent))
        .injector.get(ArchiveTrashComponent)
```

- L49　無法靜態確認 host 的值

```ts
fixture.nativeElement
```
