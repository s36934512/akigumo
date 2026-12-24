# frontend/src/features/upload-file/ui/upload-plan/upload-plan.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 12

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { archiveQueryKey } from "#app/entities/archive"; // frontend/src/entities/archive/index.ts
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import type { PostApiV1ArchiveUploadPlanBody } from "#app/shared/api/model"; // frontend/src/shared/api/model/index.ts
import { UploadFileService } from "../../model/upload-file.service"; // frontend/src/features/upload-file/model/upload-file.service.ts
import { UploadPlanComponent } from "./upload-plan.component"; // frontend/src/features/upload-file/ui/upload-plan/upload-plan.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash d90b02b72613624b198aa91994154c862998b1c2638ca9b43031a62d4ebf33e2 -->

<a id="case-545b40ad1d11678132095d3dbcea00bb241903356aae2e026b2a3f3f3783d668"></a>

## restores the dialog, pages the preview and confirms only ordered leaves

待分析 · frontend/src/features/upload-file/ui/upload-plan/upload-plan.component.spec.ts#L10 列 1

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
// L28
vi.fn(async (body: PostApiV1ArchiveUploadPlanBody) => {
        if (body.command === "CONFIRM") status = "EXECUTING";
        return {
            status,
            planId,
            target: {
                archiveId,
                operation: "APPEND_FILES",
                compression: "EXTRACT",
            },
            uploaded: 1,
            total: 1,
            parsed: 51,
            expiresAt: Date.now() + 100000,
            current: null,
            error: null,
            retryable: false,
            itemList: [
                {
                    ...itemList[0],
                    sourceId: null,
                    id: sourceId,
                    sourceOnly: true,
                },
                ...itemList,
            ],
        };
    })
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L77
expect(view.available()).toHaveLength(50)
// L79
expect(view.visibleList()).toHaveLength(40)
// L84
expect(view.stats()).toEqual({ works: 0, added: 2, versions: 0, skip: 48 })
// L86
expect(view.plan()?.status).toBe("EXECUTING")
// L87
expect(request).toHaveBeenCalledWith({
        command: "CONFIRM",
        planId,
        selectedIdList: [itemList[1].id, itemList[0].id],
    })
// L96
expect(restored.componentInstance.plan()?.status).toBe("EXECUTING")
// L105
expect(restored.componentInstance.plan()?.status).toBe("COMPLETED")
// L108
expect(client.getQueryState(detailKey)?.isInvalidated).toBe(true)
// L109
expect(client.getQueryState(["statistics"])?.isInvalidated).toBe(true)
// L111
expect(sessionStorage.getItem("uploadPlan:" + archiveId)).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L11　無法靜態確認 archiveId 的值

```ts
crypto.randomUUID()
```

- L12　無法靜態確認 planId 的值

```ts
crypto.randomUUID()
```

- L13　無法靜態確認 sourceId 的值

```ts
crypto.randomUUID()
```

- L14　無法靜態確認 itemList 的值

```ts
Array.from({ length: 50 }, (_, i) => ({
        id: crypto.randomUUID(),
        name: i + ".txt",
        path: "book.zip/" + i + ".txt",
        size: 10,
        mimeType: null,
        checksum: "abc",
        extension: "txt",
        sourceId,
        action: "CREATE_FILE_CONTAINER",
        sameName: true,
        sameContent: true,
    }))
```

- L27　可變測資

```ts
status = "READY"
```

- L28　無法靜態確認 request 的值

```ts
vi.fn(async (body: PostApiV1ArchiveUploadPlanBody) => {
        if (body.command === "CONFIRM") status = "EXECUTING";
        return {
            status,
            planId,
            target: {
                archiveId,
                operation: "APPEND_FILES",
                compression: "EXTRACT",
            },
            uploaded: 1,
            total: 1,
            parsed: 51,
            expiresAt: Date.now() + 100000,
            current: null,
            error: null,
            retryable: false,
            itemList: [
                {
                    ...itemList[0],
                    sourceId: null,
                    id: sourceId,
                    sourceOnly: true,
                },
                ...itemList,
            ],
        };
    })
```

- L68　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(UploadPlanComponent)
```

- L73　無法靜態確認 fixture 的值

```ts
open()
```

- L74　無法靜態確認 view 的值

```ts
fixture.componentInstance
```

- L93　無法靜態確認 restored 的值

```ts
open()
```

- L98　無法靜態確認 client 的值

```ts
TestBed.inject(QueryClient)
```

- L99　無法靜態確認 detailKey 的值

```ts
[...archiveQueryKey, "detail", archiveId]
```
