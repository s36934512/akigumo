# frontend/src/features/upload-file/ui/upload-drop.directive.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　5 / 0 / 5 / 0 / 45

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { Component, signal } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import Uppy from "@uppy/core";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import type { PostApiV1ArchiveIntentBody } from "#app/shared/api/model"; // frontend/src/shared/api/model/index.ts
import { UploadFileService } from "../model/upload-file.service"; // frontend/src/features/upload-file/model/upload-file.service.ts
import { UploadDropDirective } from "./upload-drop.directive"; // frontend/src/features/upload-file/ui/upload-drop.directive.ts
```

### 共用前置與清理

```ts
// L68
afterEach(() => vi.restoreAllMocks())
```

<!-- sourceHash 916754ed94272bfd23a4805025fbf7cad61777fc8d5fb8d11a35d52507989115 -->

<a id="case-6b6034c9cc81b19a941c0ac490aaaa920c37b9e97079f8f80d806c862707fac5"></a>

## ignores disabled drops and queues the file with its accepted intent id

待分析 · frontend/src/features/upload-file/ui/upload-drop.directive.spec.ts#L70 列 1

靜態擷取（static）　適用 hooks L68

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L21、L12

### Mock 設定

```ts
// L68
vi.restoreAllMocks()
// L22
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L22
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
// L27
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
// L27
vi
        .spyOn(Uppy.prototype, "addFile")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L77
expect(directive.disabled()).toBe(true)
// L81
expect(directive.disabled()).toBe(false)
// L83
expect(addFile).toHaveBeenCalledTimes(1)
// L84
expect(createIntent).toHaveBeenCalledTimes(1)
// L86
expect(parent).toEqual({ type: "ROOT" })
// L87
expect(fileList[0].metadata).toEqual({ path: "book/cover.png" })
// L88
expect(addFile).toHaveBeenCalledWith(
        expect.objectContaining({
            data: file,
            meta: { planId: expect.any(String), fileId: fileList[0].id },
        }),
    )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L71　無法靜態確認 { fixture, drop, createIntent, addFile, file } 的值

```ts
renderDropTarget()
```

- L72　無法靜態確認 directive 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L85　無法靜態確認 { parent, fileList } 的值

```ts
createIntent.mock.calls[0][0]
```

- L22　無法靜態確認 createIntent 的值

```ts
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L27　無法靜態確認 addFile 的值

```ts
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
```

- L38　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(UploadHost)
```

- L40　無法靜態確認 target 的值

```ts
fixture.debugElement.query(
        By.directive(UploadDropDirective),
    )
```

- L43　無法靜態確認 file 的值

```ts
new File(["image"], "cover.png", { type: "image/png" })
```

- L45　無法靜態確認 entry 的值

```ts
{
            isFile: true,
            fullPath: "/book/cover.png",
            file: (resolve: FileCallback) => resolve(file),
        }
```

- L50　無法靜態確認 dataTransfer 的值

```ts
{
            types: ["Files"],
            items: [{ webkitGetAsEntry: () => entry }],
        }
```

<!-- sourceHash 14d47ce0e4877d53551f0f562895df3671c485fe091d6236e95638c23ecb5ea7 -->

<a id="case-c147388c3067d66d6c2b9087fd7605f155d2dc4cd0fc7c7459441cc26e1abe6c"></a>

## preserves folder paths and skips queued uploads when the drop target is destroyed

待分析 · frontend/src/features/upload-file/ui/upload-drop.directive.spec.ts#L96 列 1

靜態擷取（static）　適用 hooks L68

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L21、L12

### Mock 設定

```ts
// L68
vi.restoreAllMocks()
// L22
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L22
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
// L27
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
// L27
vi
        .spyOn(Uppy.prototype, "addFile")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L106
expect(createIntent.mock.calls[0][0].fileList[0].metadata).toEqual({
        path: "folder/cover.png",
    })
// L111
expect(addFile).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L98　無法靜態確認 { fixture, createIntent, addFile, service, file } 的值

```ts
renderDropTarget()
```

- L102　無法靜態確認 fileList 的值

```ts
Object.assign([file], {
        item: (index: number) => (index === 0 ? file : null),
    })
```

- L105　無法靜態確認 pending 的值

```ts
service.addFilesFromFolderInput(fileList)
```

- L22　無法靜態確認 createIntent 的值

```ts
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L27　無法靜態確認 addFile 的值

```ts
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
```

- L38　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(UploadHost)
```

- L40　無法靜態確認 target 的值

```ts
fixture.debugElement.query(
        By.directive(UploadDropDirective),
    )
```

- L43　無法靜態確認 file 的值

```ts
new File(["image"], "cover.png", { type: "image/png" })
```

- L45　無法靜態確認 entry 的值

```ts
{
            isFile: true,
            fullPath: "/book/cover.png",
            file: (resolve: FileCallback) => resolve(file),
        }
```

- L50　無法靜態確認 dataTransfer 的值

```ts
{
            types: ["Files"],
            items: [{ webkitGetAsEntry: () => entry }],
        }
```

<!-- sourceHash ee85f0484036a3af64b693496cc2ae69381d35a33474219eb1978b77d771c739 -->

<a id="case-e66230057df3714b8f7988bb52e98bfe06ed52affb1d13ea05f4a7d242672104"></a>

## keeps dragging active across nested targets and rejects disabled and non-file drags

待分析 · frontend/src/features/upload-file/ui/upload-drop.directive.spec.ts#L114 列 1

靜態擷取（static）　適用 hooks L68

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L21、L12

### Mock 設定

```ts
// L119
vi.fn()
// L68
vi.restoreAllMocks()
// L22
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L22
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
// L27
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
// L27
vi
        .spyOn(Uppy.prototype, "addFile")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L129
expect(drag("dragenter", "text/plain").defaultPrevented).toBe(false)
// L130
expect(drag("dragenter").defaultPrevented).toBe(true)
// L132
expect(drag("dragover").dataTransfer.dropEffect).toBe("copy")
// L134
expect(dragging.mock.calls).toEqual([[true]])
// L138
expect(dragging.mock.calls).toEqual([[true], [false], [true], [false]])
// L143
expect(drag("dragover").dataTransfer.dropEffect).toBe("none")
// L144
expect(dragging).toHaveBeenCalledTimes(4)
// L145
expect(createIntent).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L115　無法靜態確認 { fixture, createIntent } 的值

```ts
renderDropTarget()
```

- L116　無法靜態確認 target 的值

```ts
fixture.debugElement.query(
        By.directive(UploadDropDirective),
    )
```

- L119　無法靜態確認 dragging 的值

```ts
vi.fn()
```

- L122　無法靜態確認 event 的值

```ts
Object.assign(new Event(type, { cancelable: true }), {
            dataTransfer: { types: [format], dropEffect: "" },
        })
```

- L22　無法靜態確認 createIntent 的值

```ts
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L27　無法靜態確認 addFile 的值

```ts
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
```

- L38　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(UploadHost)
```

- L40　無法靜態確認 target 的值

```ts
fixture.debugElement.query(
        By.directive(UploadDropDirective),
    )
```

- L43　無法靜態確認 file 的值

```ts
new File(["image"], "cover.png", { type: "image/png" })
```

- L45　無法靜態確認 entry 的值

```ts
{
            isFile: true,
            fullPath: "/book/cover.png",
            file: (resolve: FileCallback) => resolve(file),
        }
```

- L50　無法靜態確認 dataTransfer 的值

```ts
{
            types: ["Files"],
            items: [{ webkitGetAsEntry: () => entry }],
        }
```

<!-- sourceHash 849aa297f0f2aeff0b325e748d8668ef2d238be3fe4a54511d9b25810e0278b5 -->

<a id="case-ff3885b1cb6f08f845b1dcf647e10639ca38838a1ba659bd308234d42e63aa11"></a>

## delegates child drops to the detail once and keeps the archive choice scoped to the work

待分析 · frontend/src/features/upload-file/ui/upload-drop.directive.spec.ts#L158 列 1

靜態擷取（static）　適用 hooks L68

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L148

### Mock 設定

```ts
// L159
vi
        .fn()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L159
vi
        .fn()
// L162
vi.spyOn(Uppy.prototype, "addFile").mockReturnValue("queued")
// L162
vi.spyOn(Uppy.prototype, "addFile")
// L68
vi.restoreAllMocks()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L190
expect(detail.service.pending()?.canExtract).toBe(true)
// L192
expect(createIntent).not.toHaveBeenCalled()
// L194
expect(createIntent).toHaveBeenCalledOnce()
// L195
expect(createIntent.mock.calls[0][0]).toMatchObject({
        parent: {
            type: "ARCHIVE",
            archiveId: fixture.componentInstance.work.id,
        },
        operation: "APPEND_FILES",
        compression: "KEEP",
    })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L159　無法靜態確認 createIntent 的值

```ts
vi
        .fn()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L171　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(NestedUploadHost)
```

- L173　無法靜態確認 detail 的值

```ts
fixture.debugElement
        .query(By.css("main"))
        .injector.get(UploadDropDirective)
```

- L176　無法靜態確認 entry 的值

```ts
{
        isFile: true,
        fullPath: "/test.zip",
        file: (resolve: FileCallback) => resolve(new File(["zip"], "test.zip")),
    }
```

<!-- sourceHash ddd66368ff54d942ccec0f08fbab12781e8ee8f5cfc88b852d2a571a187f69e6 -->

<a id="case-09777af64fb00995002e92f5fe0a686e6fa7a5797282b1c4f771e8b2e49d6e89"></a>

## rejects a cancelled file drop and accepts the next gesture

待分析 · frontend/src/features/upload-file/ui/upload-drop.directive.spec.ts#L205 列 1

靜態擷取（static）　適用 hooks L68

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L21、L12

### Mock 設定

```ts
// L68
vi.restoreAllMocks()
// L22
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L22
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
// L27
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
// L27
vi
        .spyOn(Uppy.prototype, "addFile")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L214
expect(event.defaultPrevented).toBe(true)
// L218
expect(createIntent).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L206　無法靜態確認 { fixture, drop, createIntent } 的值

```ts
renderDropTarget()
```

- L207　無法靜態確認 target 的值

```ts
fixture.debugElement.query(By.directive(UploadDropDirective))
```

- L212　無法靜態確認 event 的值

```ts
new MouseEvent("contextmenu", { button: 2, bubbles: true, cancelable: true })
```

- L22　無法靜態確認 createIntent 的值

```ts
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L27　無法靜態確認 addFile 的值

```ts
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
```

- L38　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(UploadHost)
```

- L40　無法靜態確認 target 的值

```ts
fixture.debugElement.query(
        By.directive(UploadDropDirective),
    )
```

- L43　無法靜態確認 file 的值

```ts
new File(["image"], "cover.png", { type: "image/png" })
```

- L45　無法靜態確認 entry 的值

```ts
{
            isFile: true,
            fullPath: "/book/cover.png",
            file: (resolve: FileCallback) => resolve(file),
        }
```

- L50　無法靜態確認 dataTransfer 的值

```ts
{
            types: ["Files"],
            items: [{ webkitGetAsEntry: () => entry }],
        }
```
