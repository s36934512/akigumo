# frontend/src/features/upload-file/model/upload-file.service.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　6 / 0 / 6 / 0 / 30

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　UploadFileService、檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import Uppy from "@uppy/core";
import { vi } from "vitest";
import { ZodError } from "zod";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import type { PostApiV1ArchiveIntentBody } from "#app/shared/api/model"; // frontend/src/shared/api/model/index.ts
import { UploadFileService } from "./upload-file.service"; // frontend/src/features/upload-file/model/upload-file.service.ts
```

### 共用前置與清理

```ts
// L41
afterEach(() => vi.restoreAllMocks())
```

<!-- sourceHash 349b1c3ff722909c9f5d43421d9f87199b794be00b7a264bb2675bc9c04728c9 -->

<a id="case-e854eaee217a75f0cc7b0e9ff4c85a2615d258f17ab04e69b76f3782ae860e44"></a>

## UploadFileService › reads all directory batches and nested paths before submitting one intent

待分析 · frontend/src/features/upload-file/model/upload-file.service.spec.ts#L44 列 5

靜態擷取（static）　適用 hooks L41

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L10

### Mock 設定

```ts
// L41
vi.restoreAllMocks()
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L71
expect(createIntent).toHaveBeenCalledOnce()
// L73
expect(fileList.map((item) => item.metadata)).toEqual([
            { path: "book/cover.png" },
            { path: "book/sub/cover.png" },
        ])
// L77
expect(fileList[0].id).not.toBe(fileList[1].id)
// L79
expect(enqueue).toHaveBeenNthCalledWith(
                index + 1,
                expect.objectContaining({
                    meta: { planId: expect.any(String), fileId: item.id },
                }),
            )
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L45　無法靜態確認 { service, createIntent, enqueue } 的值

```ts
createUploader()
```

- L46　無法靜態確認 file 的值

```ts
new File(["cover"], "cover.png")
```

- L60　無法靜態確認 root 的值

```ts
directory(
            [entry("/book/cover.png")],
            [directory([entry("/book/sub/cover.png")])],
        )
```

- L64　無法靜態確認 itemList 的值

```ts
[
            { webkitGetAsEntry: () => null },
            { webkitGetAsEntry: () => root },
        ] as unknown as DataTransferItemList
```

- L72　無法靜態確認 { fileList } 的值

```ts
createIntent.mock.calls[0][0]
```

- L11　無法靜態確認 createIntent 的值

```ts
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L16　無法靜態確認 enqueue 的值

```ts
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
```

<!-- sourceHash 3e34f8018094b88e9077448656cabfdfa6569539ea90cdd8be56841e61bc8040 -->

<a id="case-2a131417fa0ddb87b47611cb9dd9000fe0775b7092634f942a4842290d924970"></a>

## UploadFileService › skips empty input and rejects a batch containing a zero-byte file before creating an intent

待分析 · frontend/src/features/upload-file/model/upload-file.service.spec.ts#L88 列 5

靜態擷取（static）　適用 hooks L41

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L10、L35

### Mock 設定

```ts
// L41
vi.restoreAllMocks()
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L95
expect(
            service.addFilesFromFolderInput(input),
        ).rejects.toBeInstanceOf(ZodError)
// L98
expect(createIntent).not.toHaveBeenCalled()
// L99
expect(enqueue).not.toHaveBeenCalled()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L89　無法靜態確認 { service, createIntent, enqueue } 的值

```ts
createUploader()
```

- L91　無法靜態確認 input 的值

```ts
createFileList(
            new File(["a"], "a"),
            new File([], "empty"),
        )
```

- L11　無法靜態確認 createIntent 的值

```ts
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L16　無法靜態確認 enqueue 的值

```ts
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
```

<!-- sourceHash b049ac9e6fe84abdfd0582cf2fcc5fd71d094d501ea7a8939ee8dbe6a3f792fc -->

<a id="case-86080c0bbe786cb94f408df9017e066236b0ffff9a75e2bae8307c37bcfe12b6"></a>

## UploadFileService › queues nothing on intent failure and can retry using the plain filename

待分析 · frontend/src/features/upload-file/model/upload-file.service.spec.ts#L102 列 5

靜態擷取（static）　適用 hooks L41

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L10、L35

### Mock 設定

```ts
// L105
vi
            .spyOn(console, "error")
            .mockImplementation(() => {})
// L105
vi
            .spyOn(console, "error")
// L108
createIntent.mockRejectedValueOnce(failure)
// L41
vi.restoreAllMocks()
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L112
expect(errorLog).toHaveBeenCalledWith(expect.any(String), failure)
// L113
expect(enqueue).not.toHaveBeenCalled()
// L116
expect(createIntent.mock.calls[1][0].fileList[0].metadata).toEqual({
            path: "a.txt",
        })
// L119
expect(enqueue).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L103　無法靜態確認 { service, createIntent, enqueue } 的值

```ts
createUploader()
```

- L104　無法靜態確認 failure 的值

```ts
new Error("offline")
```

- L105　無法靜態確認 errorLog 的值

```ts
vi
            .spyOn(console, "error")
            .mockImplementation(() => {})
```

- L109　無法靜態確認 input 的值

```ts
createFileList(new File(["a"], "a.txt"))
```

- L11　無法靜態確認 createIntent 的值

```ts
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L16　無法靜態確認 enqueue 的值

```ts
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
```

<!-- sourceHash fa57236356e13d2acffd5576565ae3f6425b4fcb1a78502f4c44a35dae91c56f -->

<a id="case-8eeeb4a70b3f31033995111b914231a6aee9cca5019685cda7a2a5fd213e0a8a"></a>

## waits for %s before submitting a mixed work batch

待分析 · frontend/src/features/upload-file/model/upload-file.service.spec.ts#L123 列 1 · each

靜態擷取（static）　適用 hooks L41

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 123,
    "value": [
      "KEEP",
      "EXTRACT"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L10、L35

### Mock 設定

```ts
// L41
vi.restoreAllMocks()
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L135
expect(createIntent).not.toHaveBeenCalled()
// L136
expect(service.pending()?.canExtract).toBe(true)
// L138
expect(service.pending()).toBeNull()
// L139
expect(createIntent.mock.calls[0][0]).toMatchObject({
            operation: "APPEND_FILES",
            compression,
            parent: { archiveId: target.id },
            fileList: [{ name: "Book.ZIP" }, { name: "a.txt" }],
        })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L126　無法靜態確認 { service, createIntent } 的值

```ts
createUploader()
```

- L127　無法靜態確認 target 的值

```ts
{ id: crypto.randomUUID(), type: "WORK" } as const
```

- L11　無法靜態確認 createIntent 的值

```ts
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L16　無法靜態確認 enqueue 的值

```ts
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
```

<!-- sourceHash 0f7dd56c5f59ee86a6ae15d0404de096fe777d32d901ebf65323c7bee845b49d -->

<a id="case-52220f4dc46ae27d7ee08facb35a08c7fa2b1d1169a05fee20d19962205c4513"></a>

## rejects multiple versions and sends one archive without extraction

待分析 · frontend/src/features/upload-file/model/upload-file.service.spec.ts#L147 列 1

靜態擷取（static）　適用 hooks L41

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L10、L35

### Mock 設定

```ts
// L41
vi.restoreAllMocks()
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L152
expect(createIntent).not.toHaveBeenCalled()
// L154
expect(service.pending()).toBeNull()
// L155
expect(createIntent.mock.calls[0][0]).toMatchObject({
        parent: { archiveId: target.id },
        operation: "NEW_VERSION",
    })
// L159
expect(createIntent.mock.calls[0][0].compression).toBeUndefined()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L148　無法靜態確認 { service, createIntent } 的值

```ts
createUploader()
```

- L149　無法靜態確認 target 的值

```ts
{ id: crypto.randomUUID(), type: "FILE_CONTAINER" } as const
```

- L150　無法靜態確認 file 的值

```ts
new File(["zip"], "book.zip")
```

- L11　無法靜態確認 createIntent 的值

```ts
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L16　無法靜態確認 enqueue 的值

```ts
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
```

<!-- sourceHash 4242e1cdd15327598755885ed0df3ca4fa2215d9066a508c7402bacaadf3f3c6 -->

<a id="case-8c2f755dbcd23be57d3a4ccd2ee89e11e4ca1c6bda604dc1891111d559708a2f"></a>

## uses the selected %s for direct imports

待分析 · frontend/src/features/upload-file/model/upload-file.service.spec.ts#L161 列 1 · each

靜態擷取（static）　適用 hooks L41

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 161,
    "value": [
      "COLLECTION",
      "SERIES"
    ]
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L10、L35

### Mock 設定

```ts
// L41
vi.restoreAllMocks()
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
// L11
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
// L16
vi
        .spyOn(Uppy.prototype, "addFile")
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L170
expect(createIntent.mock.calls[0][0]).toMatchObject({
            operation: "IMPORT_WORK",
            parent: { archiveId: id },
        })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L164　無法靜態確認 { service, createIntent } 的值

```ts
createUploader()
```

- L165　無法靜態確認 id 的值

```ts
crypto.randomUUID()
```

- L11　無法靜態確認 createIntent 的值

```ts
vi
        .fn<
            (input: PostApiV1ArchiveIntentBody) => Promise<{ planId: string }>
        >()
        .mockResolvedValue({ planId: crypto.randomUUID() })
```

- L16　無法靜態確認 enqueue 的值

```ts
vi
        .spyOn(Uppy.prototype, "addFile")
        .mockReturnValue("queued")
```
