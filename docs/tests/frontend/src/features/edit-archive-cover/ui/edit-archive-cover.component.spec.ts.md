# frontend/src/features/edit-archive-cover/ui/edit-archive-cover.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 6

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { EditArchiveCoverComponent } from "./edit-archive-cover.component"; // frontend/src/features/edit-archive-cover/ui/edit-archive-cover.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash f51764dccd5a431fb35317d592882de51f70fc79120dc3578882f3dc44deafb3 -->

<a id="case-009c373d50580319a643679b0a1df68aeb992834f1ce9a54859f1d8d4652522f"></a>

## edits an ordered FileContainer group locally and submits an empty list for automatic covers

待分析 · frontend/src/features/edit-archive-cover/ui/edit-archive-cover.component.spec.ts#L8 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archiveId",
    "line": 9,
    "value": "10000000-0000-4000-8000-000000000000"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L15
vi
        .fn()
        .mockResolvedValue({
            candidateList,
            custom: false,
            coverList: [candidateList[0]],
        })
// L15
vi
        .fn()
// L22
vi.fn().mockResolvedValue({ workflowId: archiveId })
// L22
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L47
expect(read).not.toHaveBeenCalled()
// L51
expect(host.querySelectorAll("[aria-pressed]")).toHaveLength(3)
// L53
expect(read).toHaveBeenCalledWith({ archiveId, includeCandidates: true })
// L63
expect(save).not.toHaveBeenCalled()
// L67
expect(host.querySelector('[role="status"]')).toBeTruthy()
// L69
expect(save).toHaveBeenCalledWith({
        archiveId,
        orderedContainerIdList: [
            candidateList[1].containerId,
            candidateList[0].containerId,
        ],
    })
// L80
expect(save).toHaveBeenLastCalledWith({
            archiveId,
            orderedContainerIdList: [],
        })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L10　無法靜態確認 candidateList 的值

```ts
["A", "B", "C"].map((name, index) => ({
        name,
        containerId: archiveId.slice(0, -1) + (index + 1),
        fileId: archiveId.slice(0, -1) + (index + 4),
    }))
```

- L15　無法靜態確認 read 的值

```ts
vi
        .fn()
        .mockResolvedValue({
            candidateList,
            custom: false,
            coverList: [candidateList[0]],
        })
```

- L22　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: archiveId })
```

- L35　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(EditArchiveCoverComponent)
```

- L38　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L40　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) => item.textContent?.trim() === text,
        )
```
