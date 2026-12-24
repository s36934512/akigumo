# frontend/src/widgets/archive-trash/ui/archive-trash/archive-trash.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　4 / 0 / 4 / 0 / 30

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { SelectionStore } from "#app/shared/model/selection-store"; // frontend/src/shared/model/selection-store/index.ts
import { ArchiveTrashComponent } from "./archive-trash.component"; // frontend/src/widgets/archive-trash/ui/archive-trash/archive-trash.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 35d1de20b6bd7895843d99830cf123b2ff9b8c0db27cb4d7b080e8f104d3032f -->

<a id="case-3f225005e4f7a226eb40a2efbc629263a01322e91e62a63310c72ddcfe7f2f70"></a>

## retains existing deletions while retrying a failed next page

待分析 · frontend/src/widgets/archive-trash/ui/archive-trash/archive-trash.component.spec.ts#L30 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L8

### Mock 設定

```ts
// L31
vi
        .fn()
        .mockResolvedValueOnce(createTrashPage(1))
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce(createTrashPage(2))
// L31
vi
        .fn()
        .mockResolvedValueOnce(createTrashPage(1))
        .mockRejectedValueOnce(new Error("offline"))
// L31
vi
        .fn()
        .mockResolvedValueOnce(createTrashPage(1))
// L31
vi
        .fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L58
expect(host.querySelectorAll("article")).toHaveLength(1)
// L59
expect(getMoreButton()?.textContent?.trim()).toBe(label)
// L65
expect(host.querySelectorAll("article")).toHaveLength(2)
// L66
expect(getMoreButton()).toBeNull()
// L68
expect(getTrash.mock.calls.map(([body]) => body.page)).toEqual([1, 2, 2])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L31　無法靜態確認 getTrash 的值

```ts
vi
        .fn()
        .mockResolvedValueOnce(createTrashPage(1))
        .mockRejectedValueOnce(new Error("offline"))
        .mockResolvedValueOnce(createTrashPage(2))
```

- L51　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveTrashComponent)
```

- L52　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

<!-- sourceHash fdf768680188a8c0a6d1dd0d7e756d85e75e3e6cf59b75c264c3131db6e40f6c -->

<a id="case-682fb36b94e6101ae922b76646e0c28eb3a6743bd07c07004a34f6019aa4534b"></a>

## selects deletion ids independently, reflects external clearing and prevents expansion in selection mode

待分析 · frontend/src/widgets/archive-trash/ui/archive-trash/archive-trash.component.spec.ts#L135 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L71、L8

### Mock 設定

```ts
// L94
vi.fn().mockResolvedValue({
        ...page,
        deletionList,
        pagination: { ...page.pagination, totalPage: 1, hasNextPage: false },
    })
// L94
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L143
expect(store.selectedIdList()).toEqual(deletionList.map((item) => item.id))
// L144
expect(first.querySelector("button")).toBeNull()
// L145
expect(first.querySelector('[aria-label="已選取"]')).not.toBeNull()
// L149
expect(store.singleSelectedId()).toBe(deletionList[1].id)
// L150
expect(first.querySelector('[aria-label="已選取"]')).toBeNull()
// L151
expect(second.querySelector('[aria-label="已選取"]')).not.toBeNull()
// L154
expect(second.querySelector('[aria-label="已選取"]')).toBeNull()
// L118
expect(host.querySelectorAll("article")).toHaveLength(2)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L137　無法靜態確認 { fixture, first, second, doubleClick, store, deletionList } 的值

```ts
await renderDeletions()
```

- L72　無法靜態確認 page 的值

```ts
createTrashPage(1)
```

- L73　無法靜態確認 deletionList 的值

```ts
[1, 2].map((index) => ({
        ...createTrashPage(index).deletionList[0],
        affectedArchiveCount: 1,
        selectedArchiveList: [
            {
                archive: {
                    id: `book-${index}`,
                    name: `Book ${index}`,
                    type: "WORK",
                    status: "DELETED",
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    publishedDate: null,
                    description: null,
                    deletedAt: "2026-01-02T00:00:00Z",
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    }))
```

- L94　無法靜態確認 getTrash 的值

```ts
vi.fn().mockResolvedValue({
        ...page,
        deletionList,
        pagination: { ...page.pagination, totalPage: 1, hasNextPage: false },
    })
```

- L114　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveTrashComponent)
```

- L115　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L120　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("article")
```

<!-- sourceHash db437877faa1f67f2dc798f38df5fecb4e9cac54924597c5baf916b19f5da660 -->

<a id="case-84970f3697e3337db43ae7d4c2c9251919048cb1e1be9496cf785432f7d2a0f1"></a>

## expands one deletion at a time and routes nested archive clicks without reopening the deletion

待分析 · frontend/src/widgets/archive-trash/ui/archive-trash/archive-trash.component.spec.ts#L157 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L71、L8

### Mock 設定

```ts
// L160
vi.fn()
// L161
vi.fn()
// L162
vi.fn()
// L94
vi.fn().mockResolvedValue({
        ...page,
        deletionList,
        pagination: { ...page.pagination, totalPage: 1, hasNextPage: false },
    })
// L94
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L168
expect(first.querySelector("button")?.textContent).toContain("Book 1")
// L170
expect(first.querySelector("button")).toBeNull()
// L176
expect(open).toHaveBeenCalledExactlyOnceWith({
        deletionId: deletionList[1].id,
        archiveId: "book-2",
    })
// L180
expect(navigate).toHaveBeenCalledExactlyOnceWith("book-2")
// L181
expect(deletion).toHaveBeenCalledExactlyOnceWith(deletionList[0].id)
// L187
expect(open).toHaveBeenCalledOnce()
// L188
expect(navigate).toHaveBeenCalledOnce()
// L118
expect(host.querySelectorAll("article")).toHaveLength(2)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L159　無法靜態確認 { fixture, first, second, doubleClick, deletionList } 的值

```ts
await renderDeletions()
```

- L160　無法靜態確認 open 的值

```ts
vi.fn()
```

- L161　無法靜態確認 navigate 的值

```ts
vi.fn()
```

- L162　無法靜態確認 deletion 的值

```ts
vi.fn()
```

- L172　無法靜態確認 child 的值

```ts
second.querySelector("button")
```

- L72　無法靜態確認 page 的值

```ts
createTrashPage(1)
```

- L73　無法靜態確認 deletionList 的值

```ts
[1, 2].map((index) => ({
        ...createTrashPage(index).deletionList[0],
        affectedArchiveCount: 1,
        selectedArchiveList: [
            {
                archive: {
                    id: `book-${index}`,
                    name: `Book ${index}`,
                    type: "WORK",
                    status: "DELETED",
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    publishedDate: null,
                    description: null,
                    deletedAt: "2026-01-02T00:00:00Z",
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    }))
```

- L94　無法靜態確認 getTrash 的值

```ts
vi.fn().mockResolvedValue({
        ...page,
        deletionList,
        pagination: { ...page.pagination, totalPage: 1, hasNextPage: false },
    })
```

- L114　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveTrashComponent)
```

- L115　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L120　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("article")
```

<!-- sourceHash f5a4f10a4c6ebf8193f7952f9e3dd22437f547d3987326f8d7bcad279264d2a7 -->

<a id="case-19a9deef996ac15ba86702ab919e15bbdb5627630ae75478096942126675a3a2"></a>

## protects trash entries from collection Delete and dismisses only the selection

待分析 · frontend/src/widgets/archive-trash/ui/archive-trash/archive-trash.component.spec.ts#L191 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L71、L8

### Mock 設定

```ts
// L94
vi.fn().mockResolvedValue({
        ...page,
        deletionList,
        pagination: { ...page.pagination, totalPage: 1, hasNextPage: false },
    })
// L94
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L198
expect(remove.defaultPrevented).toBe(false)
// L199
expect(selection.hasSelection()).toBe(true)
// L201
expect(selection.hasSelection()).toBe(false)
// L118
expect(host.querySelectorAll("article")).toHaveLength(2)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L192　無法靜態確認 { fixture, deletionList } 的值

```ts
await renderDeletions()
```

- L193　無法靜態確認 selection 的值

```ts
TestBed.inject(SelectionStore)
```

- L196　無法靜態確認 remove 的值

```ts
new KeyboardEvent("keydown", { key: "Delete", cancelable: true })
```

- L72　無法靜態確認 page 的值

```ts
createTrashPage(1)
```

- L73　無法靜態確認 deletionList 的值

```ts
[1, 2].map((index) => ({
        ...createTrashPage(index).deletionList[0],
        affectedArchiveCount: 1,
        selectedArchiveList: [
            {
                archive: {
                    id: `book-${index}`,
                    name: `Book ${index}`,
                    type: "WORK",
                    status: "DELETED",
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    publishedDate: null,
                    description: null,
                    deletedAt: "2026-01-02T00:00:00Z",
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    }))
```

- L94　無法靜態確認 getTrash 的值

```ts
vi.fn().mockResolvedValue({
        ...page,
        deletionList,
        pagination: { ...page.pagination, totalPage: 1, hasNextPage: false },
    })
```

- L114　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveTrashComponent)
```

- L115　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L120　無法靜態確認 [first, second] 的值

```ts
host.querySelectorAll("article")
```
