# frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　22 / 0 / 22 / 0 / 367

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { HttpErrorResponse } from "@angular/common/http";
import { CdkDrag, CdkDragPreview, CdkDropList } from "@angular/cdk/drag-drop";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { DialogService, DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DeleteArchiveDialogComponent } from "#app/features/delete-archive"; // frontend/src/features/delete-archive/index.ts
import { ReorderArchiveComponent } from "#app/features/reorder-archive"; // frontend/src/features/reorder-archive/index.ts
import { UploadDropDirective } from "#app/features/upload-file"; // frontend/src/features/upload-file/index.ts
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import type { PostApiV1ArchiveQueryBody } from "#app/shared/api/model"; // frontend/src/shared/api/model/index.ts
import { OverflowTextDirective } from "#app/shared/ui/overflow-text"; // frontend/src/shared/ui/overflow-text/index.ts
import { OverlayPanelDirective } from "#app/shared/ui/overlay-panel"; // frontend/src/shared/ui/overlay-panel/index.ts
import { ArchiveCollectionComponent } from "./archive-collection.component"; // frontend/src/widgets/archive-collection/ui/archive-collection.component.ts
import { ArchiveCollectionToolbarComponent } from "./archive-collection-toolbar/archive-collection-toolbar.component"; // frontend/src/widgets/archive-collection/ui/archive-collection-toolbar/archive-collection-toolbar.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 52f51a0dbc5546cbb8327744115e239b0f983e3db12baebdc1a7274f425dc632 -->

<a id="case-b0062d3cfb5d2cabd0ca990a868cbfe393b159eabbde9a27833a78edee2f636b"></a>

## keeps grid cards cover-only and preserves clicks on the list name

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L120 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L19、L23、L20、L21

### Mock 設定

```ts
// L131
vi.fn()
// L132
vi.fn()
// L133
vi.fn()
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L123
expect(fixture.debugElement.query(By.directive(OverflowTextDirective))).toBeNull()
// L129
expect(name.textContent?.trim()).toBe(firstId)
// L140
expect(click).toHaveBeenCalledExactlyOnceWith(firstId)
// L141
expect(doubleClick).toHaveBeenCalledExactlyOnceWith(firstId)
// L142
expect(middleClick).toHaveBeenCalledExactlyOnceWith(firstId)
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L121　無法靜態確認 { fixture } 的值

```ts
await renderCollection()
```

- L122　無法靜態確認 toolbar 的值

```ts
fixture.debugElement.query(By.directive(ArchiveCollectionToolbarComponent))
```

- L126　無法靜態確認 name 的值

```ts
fixture.debugElement.query(
        By.directive(OverflowTextDirective),
    ).nativeElement
```

- L130　無法靜態確認 collection 的值

```ts
fixture.componentInstance
```

- L131　無法靜態確認 click 的值

```ts
vi.fn()
```

- L132　無法靜態確認 doubleClick 的值

```ts
vi.fn()
```

- L133　無法靜態確認 middleClick 的值

```ts
vi.fn()
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash ddf8fa954b3f083bb09473b03544f9824066a9bb45110cc2efdff36099c7505f -->

<a id="case-0582ea2923b448ea2ebcedc32c14d94953d1d35a8921bc64d9a6cfdf9c7ef301"></a>

## only pauses the list preview while hovering an overflowing name

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L145 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L23、L19、L20、L21

### Mock 設定

```ts
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L156
expect(panel.paused()).toBe(false)
// L162
expect(panel.paused()).toBe(true)
// L163
expect(document.querySelector('[role="tooltip"]')?.textContent).toContain("Long archive name")
// L166
expect(panel.paused()).toBe(false)
// L167
expect(document.querySelector('[role="tooltip"]')).toBeNull()
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L146　無法靜態確認 { fixture } 的值

```ts
await renderCollection()
```

- L147　無法靜態確認 toolbar 的值

```ts
fixture.debugElement.query(By.directive(ArchiveCollectionToolbarComponent))
```

- L150　無法靜態確認 label 的值

```ts
fixture.debugElement.query(By.directive(OverflowTextDirective))
```

- L151　無法靜態確認 panel 的值

```ts
fixture.debugElement.query(By.directive(OverlayPanelDirective))
        .injector.get(OverlayPanelDirective)
```

- L153　無法靜態確認 name 的值

```ts
label.nativeElement
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash f4922de166f3c0c62de33d673486691fd7bd055968e668c25e1103346eaaa3b2 -->

<a id="case-91da063f4b232494935f9c1b59ff6212af5bf785463cacc86a2a50e8497f8924"></a>

## applies a reordered draft once, resets pagination and only permits manual position ASC

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L170 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "sort",
    "line": 188,
    "value": [
      {
        "field": "position",
        "direction": "asc"
      },
      {
        "field": "name",
        "direction": "desc"
      }
    ]
  },
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L23、L19、L20、L21

### Mock 設定

```ts
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L176
expect(host.textContent).toContain("第 2 / 2 頁")
// L181
expect(reorder.canStart()).toBe(true)
// L182
expect(query).toHaveBeenCalledTimes(2)
// L186
expect(host.textContent).toContain("第 1 / 2 頁")
// L192
expect(query).toHaveBeenCalledTimes(3)
// L193
expect(query.mock.calls[2][0].query).toMatchObject({ cursor: null, sort })
// L194
expect(reorder.canStart()).toBe(false)
// L196
expect(order).not.toHaveBeenCalled()
// L200
expect(archiveDrag.injector.get(CdkDrag).disabled).toBe(true)
// L204
expect(list.injector.get(CdkDropList)).toBeDefined()
// L210
expect(query).toHaveBeenCalledTimes(3)
// L212
expect(query.mock.calls[3][0].query).toMatchObject({
        cursor: null,
        sort: [...sort].reverse(),
    })
// L216
expect(query.mock.calls[2][0].query.sort).toEqual(sort)
// L220
expect(query).toHaveBeenCalledTimes(4)
// L224
expect(reorder.canStart()).toBe(true)
// L226
expect(save).not.toHaveBeenCalled()
// L227
expect(query.mock.calls[4][0].query).toMatchObject({
        cursor: null,
        sort: [{ field: "position", direction: "asc" }],
    })
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L172　無法靜態確認 { fixture, host, reorder, query, order, save, clickButton } 的值

```ts
await renderCollection()
```

- L197　無法靜態確認 archiveDrag 的值

```ts
fixture.debugElement.query(
        By.css(".archive-collection__drag-item"),
    )
```

- L203　無法靜態確認 list 的值

```ts
fixture.debugElement.query(By.css("feature-sort-archive ol"))
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash ae7912c2e7a02bb23bcb0fcd3d5402d3daa8a7d16f6d2fc3242d41407b931352 -->

<a id="case-3794939a4e8f224cdadd7d9ef6730355e21f3f9a70e1677cbeb5c14ced83abce"></a>

## validates every page and saves the reordered ids under the same parent

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L233 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L21、L20、L19、L23

### Mock 設定

```ts
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L236
expect(order).not.toHaveBeenCalled()
// L239
expect(order).toHaveBeenCalledWith({
        parent: { type: "ARCHIVE", archiveId: parentId },
    })
// L242
expect(query.mock.calls.map(([body]) => body.query.cursor)).toEqual([
        null,
        null,
        "next",
    ])
// L247
expect(drop.disabled()).toBe(true)
// L248
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(2)
// L252
expect(archiveDrag.injector.get(CdkDrag).disabled).toBe(false)
// L256
expect(saveButton.disabled).toBe(true)
// L259
expect(reorder.archiveList().map((item) => item.archive.id)).toEqual([
        lastId,
        firstId,
    ])
// L266
expect(save).toHaveBeenCalledWith({
            parent: { type: "ARCHIVE", archiveId: parentId },
            expectedCollectionRevision: "7",
            orderedArchiveIdList: [lastId, firstId],
        })
// L271
expect(drop.disabled()).toBe(false)
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L235　無法靜態確認 { fixture, host, reorder, drop, query, order, save } 的值

```ts
await renderCollection()
```

- L249　無法靜態確認 archiveDrag 的值

```ts
fixture.debugElement.query(
        By.css(".archive-collection__drag-item"),
    )
```

- L253　無法靜態確認 saveButton 的值

```ts
host.querySelectorAll<HTMLButtonElement>(
        "feature-reorder-archive button",
    )[1]
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash 77565b286bdca6ac7bb05f51a3ecfe23dc2b74f45e70a543ac6d02caa8151319 -->

<a id="case-2572d1bd0b5a2057cbf073a92f6ebe82f449b17630213f8ab9139abc64542282"></a>

## prevents duplicate fields and discards edits on cancel, including keyboard reordering

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L275 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L23、L19、L20、L21

### Mock 設定

```ts
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L286
expect(Array.from(field.options, (option) => option.value)).toEqual([
        "position",
        "name",
        "createdAt",
        "updatedAt",
    ])
// L298
expect(fieldList().map((select) => select.value)).toEqual([
        "updatedAt",
        "position",
        "name",
        "createdAt",
    ])
// L305
expect(
            Array.from(select.options).filter((option) => !option.disabled),
        ).toHaveLength(1)
// L312
expect(add?.disabled).toBe(true)
// L315
expect(fieldList().map((select) => select.value)).toEqual([
        "position",
        "updatedAt",
        "createdAt",
    ])
// L322
expect(fieldList().map((select) => select.value)).toEqual(["position"])
// L323
expect(query).toHaveBeenCalledTimes(1)
// L328
expect(host.querySelector("entity-archive-card")).toBeTruthy()
// L330
expect(reorder.canStart()).toBe(false)
// L331
expect(query).toHaveBeenCalledTimes(2)
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L277　無法靜態確認 { fixture, host, query, clickButton, reorder } 的值

```ts
await renderCollection()
```

- L285　無法靜態確認 [field] 的值

```ts
fieldList()
```

- L309　無法靜態確認 add 的值

```ts
Array.from(host.querySelectorAll("button")).find(
        (button) => button.textContent?.trim() === "新增條件",
    )
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash d9fd2266f56123f4a3faff74658c4ee0cf0072f3cb29582cdb9440191647a5ea -->

<a id="case-cc80c44286cf3e7f8e581f030b06fcbab351c33dacc84da92831c8815d055df7"></a>

## refuses inconsistent order snapshots and discards drafts when changing scope

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L334 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L20、L19、L23、L21

### Mock 設定

```ts
// L336
order.mockResolvedValueOnce({ collectionRevision: "7", orderedChildIdList: [lastId, firstId] })
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L339
expect(reorder.active()).toBe(false)
// L340
expect(host.querySelector('[role="alert"]')?.textContent).toContain(
        "不一致",
    )
// L345
expect(reorder.active()).toBe(true)
// L349
expect(reorder.active()).toBe(false)
// L350
expect(save).not.toHaveBeenCalled()
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L335　無法靜態確認 { fixture, host, reorder, order, save } 的值

```ts
await renderCollection()
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash 3313a065520501f0bd6d8f83a9534358ca0c647bdf611a0a965800be0b2b5b05 -->

<a id="case-ab75b9412220875c803f4a9306576cb2c7005d5e3c40d0410d497af5726c27cb"></a>

## keeps selection and filtering out of manual ordering and supports list pagination

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L353 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L23、L19、L20、L21

### Mock 設定

```ts
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L360
expect(host.querySelectorAll("entity-archive-list-item")).toHaveLength(1)
// L367
expect(host.textContent).toContain("第 2 / 2 頁")
// L372
expect(reorder.canStart()).toBe(false)
// L377
expect(order).not.toHaveBeenCalled()
// L378
expect(host.textContent).not.toContain("第 2 / 2 頁")
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L354　無法靜態確認 { fixture, host, reorder, order } 的值

```ts
await renderCollection()
```

- L355　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L361　無法靜態確認 next 的值

```ts
Array.from(host.querySelectorAll("button")).find(
        (button) => button.textContent?.trim() === "下一頁",
    )
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash a9a638c95bc285bee069aa682557517c47e072dfadf731103b3875deda5dc4c3 -->

<a id="case-6be3f79d7bcc1d962ed107f46884676e965aed6a85f9b323b57a00c9031a78e0"></a>

## keeps the %s anchor while alternating directions after eviction

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L381 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 381,
    "value": [
      "grid",
      "list"
    ]
  },
  {
    "name": "cursorList",
    "line": 388,
    "value": [
      null,
      "second",
      "third",
      "fourth",
      "fifth",
      "sixth"
    ]
  },
  {
    "name": "previousList",
    "line": 396,
    "value": [
      null,
      "beforeB",
      "beforeC",
      "beforeD",
      "beforeE",
      "beforeF"
    ]
  },
  {
    "name": "selector",
    "line": 470,
    "value": ".archive-collection__drag-item"
  },
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L19、L23、L21、L20

### Mock 設定

```ts
// L407
query.mockClear()
// L408
query.mockImplementation(async ({ query }) => {
            const token = query.cursor ?? null;
            const forwardIndex = cursorList.indexOf(token);
            const index =
                forwardIndex >= 0
                    ? forwardIndex
                    : previousList.indexOf(token) - 1;
            const page = createPage(false);
            page.data.archiveList[0].archive.id = idList[index];
            page.data.pagination = {
                total: idList.length,
                pageSize: 1,
                hasNextPage: index < idList.length - 1,
                hasPreviousPage: index > 0,
                nextCursor: cursorList[index + 1] ?? null,
                previousCursor: previousList[index],
            };
            return page;
        })
// L474
vi.spyOn(anchor, "getBoundingClientRect").mockImplementation(() => {
            const index = Array.from(
                viewport.querySelectorAll(selector),
            ).indexOf(anchor);
            return new DOMRect(
                0,
                index * height - viewport.scrollTop,
                120,
                height,
            );
        })
// L474
vi.spyOn(anchor, "getBoundingClientRect")
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L436
expect(query).toHaveBeenCalledTimes(3)
// L446
expect(getIdList()).toEqual(idList.slice(0, 1))
// L450
expect(archiveItem.componentInstance.scope()).toEqual({
            type: "PARENT",
            parentId,
        })
// L466
expect(getIdList().at(-1)).toBe(idList[index])
// L469
expect(getIdList()).toEqual(idList.slice(1))
// L490
expect(getIdList()).toEqual(idList.slice(0, 5))
// L491
expect(viewport.scrollTop).toBe(12 + height)
// L492
expect(anchor.getBoundingClientRect().top).toBe(-12)
// L494
expect(
            query.mock.calls.filter(
                ([body]) => body.query.cursor === "beforeB",
            ),
        ).toHaveLength(1)
// L502
expect(getIdList()).toEqual(idList.slice(1))
// L505
expect(body.query.sort).toEqual(toolbar.sortList())
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L384　無法靜態確認 { fixture, host, query } 的值

```ts
await renderCollection()
```

- L385　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
            .query(By.directive(ArchiveCollectionToolbarComponent))
            .injector.get(ArchiveCollectionToolbarComponent)
```

- L404　無法靜態確認 idList 的值

```ts
cursorList.map(
            (_, index) => firstId.slice(0, -1) + (index + 1),
        )
```

- L409　無法靜態確認 token 的值

```ts
query.cursor ?? null
```

- L410　無法靜態確認 forwardIndex 的值

```ts
cursorList.indexOf(token)
```

- L412　無法靜態確認 index 的值

```ts
forwardIndex >= 0
                    ? forwardIndex
                    : previousList.indexOf(token) - 1
```

- L415　無法靜態確認 page 的值

```ts
createPage(false)
```

- L438　無法靜態確認 viewport 的值

```ts
host.querySelector<HTMLElement>(
            ".archive-collection__viewport",
        )
```

- L447　無法靜態確認 archiveItem 的值

```ts
fixture.debugElement.query(
            By.css("entity-archive-card, entity-archive-list-item"),
        )
```

- L462　可變測資

```ts
index = 1
```

- L471　無法靜態確認 anchor 的值

```ts
viewport.querySelector<HTMLElement>(selector)
```

- L473　無法靜態確認 height 的值

```ts
viewMode === "grid" ? 180 : 64
```

- L475　無法靜態確認 index 的值

```ts
Array.from(
                viewport.querySelectorAll(selector),
            ).indexOf(anchor)
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash 7a74478efab387fde0a9c598d2b45708046d06a2e10ca2bf523bddfcfb687be1 -->

<a id="case-bc0f3b5bb23d76096550f715acf9aeaefe34632a48cca1449feaf36a0b172c7b"></a>

## normalizes toolbar filters and ignores a late page from the previous search

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L510 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L23、L19、L20、L21

### Mock 設定

```ts
// L513
query.mockImplementationOnce(
        () =>
            new Promise((resolve) => {
                finishOld = resolve;
            }),
    )
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L523
expect(query.mock.calls.at(-1)?.[0].query.cursor).toBe("next")
// L538
expect(query.mock.calls.at(-1)?.[0].query).toMatchObject({
            cursor: null,
            search: "book",
            archiveType: ["SERIES", "WORK"],
            sort: [{ field: "position", direction: "desc" }],
        })
// L544
expect(host.textContent).toContain("第 1 / 2 頁")
// L550
expect(
        fixture.componentInstance.archiveList().map((item) => item.archive.id),
    ).toEqual([firstId])
// L553
expect(host.textContent).toContain("第 1 / 2 頁")
// L556
expect(query.mock.calls.at(-1)?.[0].query.archiveType).toEqual(["SERIES"])
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L511　無法靜態確認 { fixture, host, query, clickButton } 的值

```ts
await renderCollection()
```

- L519　無法靜態確認 next 的值

```ts
Array.from(host.querySelectorAll("button")).find(
        (item) => item.textContent?.trim() === "下一頁",
    )
```

- L524　無法靜態確認 input 的值

```ts
host.querySelector<HTMLInputElement>('input[type="search"]')
```

- L526　無法靜態確認 [work, series] 的值

```ts
host.querySelectorAll<HTMLInputElement>(
        'details input[type="checkbox"]',
    )
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash dc5f19917ab85385af12c3267f5263d65fcb486dd1abd3ce0887f3de21777c02 -->

<a id="case-b150c062b20b18c87a275bff546fb0045520697d9f2b28d308cbc6091c36045b"></a>

## restores order and selection on %s failure

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L559 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 559,
    "value": [
      "offline",
      "conflict",
      "worker",
      "unconfirmed"
    ]
  },
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L19、L20、L23、L21

### Mock 設定

```ts
// L563
status.mockRejectedValueOnce(new Error("offline"))
// L564
status.mockResolvedValueOnce({ status: "FAILED" })
// L566
save.mockRejectedValueOnce(
                reason === "conflict"
                    ? new HttpErrorResponse({ status: 409 })
                    : new Error("offline"),
            )
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L579
expect(host.querySelector('[role="alert"]')?.textContent).toContain(
                reason === "conflict"
                    ? "集合已變更"
                    : reason === "unconfirmed"
                      ? "尚未確認結果"
                      : "無法儲存",
            )
// L587
expect(reorder.active()).toBe(false)
// L588
expect(save).toHaveBeenCalledTimes(1)
// L589
expect(fixture.componentInstance.selection.selectedIdList()).toEqual([firstId])
// L590
expect(fixture.componentInstance.archiveList()[0].archive.id).toBe(firstId)
// L592
expect(reorder.archiveList().map((item) => item.archive.id)).toEqual([firstId, lastId])
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L562　無法靜態確認 { fixture, host, reorder, save, status, clickButton } 的值

```ts
await renderCollection()
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash bc3954b059a98c6a519e07a1f86254a5413dc8b1f5fc9bc682d46a561565761f -->

<a id="case-aa0ef15b165fae9852991a4ba004e65c6873c66ccded493fcdcbe11d50bdc388"></a>

## fills 1–12 columns from one shared page and preserves numbered page boundaries

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L671 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L596、L62、L19、L23、L20、L21

### Mock 設定

```ts
// L611
query.mockClear()
// L612
query.mockImplementation(async ({ query }) => {
        const start = Number(query.cursor ?? 0);
        if (start === 30) await pending;
        const page = createPage(false);
        const item = page.data.archiveList[0];
        page.data.archiveList = idList.slice(start, start + 30).map((id) => ({
            ...item,
            archive: { ...item.archive, id, name: id },
            currentFileId: id,
        }));
        page.data.pagination = {
            total,
            pageSize: 30,
            hasPreviousPage: start > 0,
            previousCursor: start > 0 ? String(start - 30) : null,
            hasNextPage: start + 30 < total,
            nextCursor: start + 30 < total ? String(start + 30) : null,
        };
        return page;
    })
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L678
expect(getCursorList()).toEqual([null, "30"])
// L685
expect(getCursorList()).toEqual([null, "30", "60"])
// L688
expect(query.mock.calls.every(([body]) => body.query.pageSize === 30)).toBe(
        true,
    )
// L640
expect(
                    fixture.componentInstance
                        .archiveList()
                        .map((item) => item.archive.id),
                ).toEqual(idList.slice(start, end))
// L645
expect(
                    host.querySelectorAll("entity-archive-card"),
                ).toHaveLength(end - start)
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L673　無法靜態確認 { changeColumns, expectRange, getCursorList, clickButton, query } 的值

```ts
await renderGrid(72)
```

- L674　可變測資

```ts
count = 1
```

- L602　無法靜態確認 { fixture, host, query, clickButton } 的值

```ts
await renderCollection()
```

- L603　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L606　無法靜態確認 idList 的值

```ts
Array.from(
        { length: total },
        (_, index) =>
            firstId.slice(0, -12) + String(index + 1).padStart(12, "0"),
    )
```

- L613　無法靜態確認 start 的值

```ts
Number(query.cursor ?? 0)
```

- L615　無法靜態確認 page 的值

```ts
createPage(false)
```

- L616　無法靜態確認 item 的值

```ts
page.data.archiveList[0]
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash 9bb34cbe02b15bfb5f75d8eb01326364992f83af0c3e609322c64a5acf2f717d -->

<a id="case-8ed5a1a8ba9fc83502b6ccec65b12c2b175fb108819c8644426cf7a3117ad150"></a>

## shares infinite scroll and row requests at prefetch depth %i

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L693 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 693,
    "value": [
      0,
      2
    ]
  },
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L596、L62、L19、L23、L20、L21

### Mock 設定

```ts
// L611
query.mockClear()
// L612
query.mockImplementation(async ({ query }) => {
        const start = Number(query.cursor ?? 0);
        if (start === 30) await pending;
        const page = createPage(false);
        const item = page.data.archiveList[0];
        page.data.archiveList = idList.slice(start, start + 30).map((id) => ({
            ...item,
            archive: { ...item.archive, id, name: id },
            currentFileId: id,
        }));
        page.data.pagination = {
            total,
            pageSize: 30,
            hasPreviousPage: start > 0,
            previousCursor: start > 0 ? String(start - 30) : null,
            hasNextPage: start + 30 < total,
            nextCursor: start + 30 < total ? String(start + 30) : null,
        };
        return page;
    })
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L704
expect(getCursorList()).toEqual(depth ? [null, "30", "60"] : [null])
// L712
expect(host.querySelectorAll("entity-archive-list-item")).toHaveLength(
            60,
        )
// L720
expect(getCursorList()).toEqual([null, "30", "60"])
// L640
expect(
                    fixture.componentInstance
                        .archiveList()
                        .map((item) => item.archive.id),
                ).toEqual(idList.slice(start, end))
// L645
expect(
                    host.querySelectorAll("entity-archive-card"),
                ).toHaveLength(end - start)
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L703　無法靜態確認 {             host,             changeColumns,             expectRange,             getCursorList,             toolbar,             fixture,         } 的值

```ts
await renderGrid(68, true, depth)
```

- L707　無法靜態確認 viewport 的值

```ts
host.querySelector(".archive-collection__viewport")!
```

- L708　可變測資

```ts
i = 0
```

- L602　無法靜態確認 { fixture, host, query, clickButton } 的值

```ts
await renderCollection()
```

- L603　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L606　無法靜態確認 idList 的值

```ts
Array.from(
        { length: total },
        (_, index) =>
            firstId.slice(0, -12) + String(index + 1).padStart(12, "0"),
    )
```

- L613　無法靜態確認 start 的值

```ts
Number(query.cursor ?? 0)
```

- L615　無法靜態確認 page 的值

```ts
createPage(false)
```

- L616　無法靜態確認 item 的值

```ts
page.data.archiveList[0]
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash 63934fab28f58617fdb50a8e593aa8dc9322370b2c8309285aada9bfe8d3c5b2 -->

<a id="case-679623ea19f394dd12ef58ce0778b281ee00e44bd09b6732dba1acfeb3e66468"></a>

## coalesces rapid column changes and consumes a short final page without an empty next page

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L724 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L596、L62、L19、L23、L20、L21

### Mock 設定

```ts
// L611
query.mockClear()
// L612
query.mockImplementation(async ({ query }) => {
        const start = Number(query.cursor ?? 0);
        if (start === 30) await pending;
        const page = createPage(false);
        const item = page.data.archiveList[0];
        page.data.archiveList = idList.slice(start, start + 30).map((id) => ({
            ...item,
            archive: { ...item.archive, id, name: id },
            currentFileId: id,
        }));
        page.data.pagination = {
            total,
            pageSize: 30,
            hasPreviousPage: start > 0,
            previousCursor: start > 0 ? String(start - 30) : null,
            hasNextPage: start + 30 < total,
            nextCursor: start + 30 < total ? String(start + 30) : null,
        };
        return page;
    })
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L743
expect(getCursorList()).toEqual([null, "30"])
// L744
expect(host.textContent).toContain("第 1 / 1 頁")
// L747
expect(fixture.componentInstance.totalPage()).toBe(2)
// L752
expect(host.textContent).toContain("第 1 / 1 頁")
// L640
expect(
                    fixture.componentInstance
                        .archiveList()
                        .map((item) => item.archive.id),
                ).toEqual(idList.slice(start, end))
// L645
expect(
                    host.querySelectorAll("entity-archive-card"),
                ).toHaveLength(end - start)
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L726　無法靜態確認 pending 的值

```ts
new Promise<void>((resolve) => {
        resolvePage = resolve;
    })
```

- L736　無法靜態確認 {         changeColumns,         expectRange,         getCursorList,         host,         fixture,         clickButton,     } 的值

```ts
await renderGrid(31, false, 0, pending)
```

- L602　無法靜態確認 { fixture, host, query, clickButton } 的值

```ts
await renderCollection()
```

- L603　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L606　無法靜態確認 idList 的值

```ts
Array.from(
        { length: total },
        (_, index) =>
            firstId.slice(0, -12) + String(index + 1).padStart(12, "0"),
    )
```

- L613　無法靜態確認 start 的值

```ts
Number(query.cursor ?? 0)
```

- L615　無法靜態確認 page 的值

```ts
createPage(false)
```

- L616　無法靜態確認 item 的值

```ts
page.data.archiveList[0]
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash 55b7613092856e9290795d75fedd5ca8d10de3d418a30d9fc600db1e4ce9b934 -->

<a id="case-f746a178b3ad5ef538ed8444228f50b3a12302ae03f090c0087d272d947f5a76"></a>

## preserves selection across cursor pages and clears only after confirmed batch deletion

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L780 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  },
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L755、L20、L21、L19、L23

### Mock 設定

```ts
// L800
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValueOnce(cancel)
        .mockReturnValueOnce(confirm)
// L800
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValueOnce(cancel)
// L800
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L795
expect(getItemList()[0].dataset["marqueeId"]).toBe(lastId)
// L805
expect(open).toHaveBeenCalledWith(
        DeleteArchiveDialogComponent,
        expect.objectContaining({
            inputValues: {
                parent: { type: "ARCHIVE", archiveId: parentId },
                archiveIdList: [firstId, lastId],
            },
        }),
    )
// L815
expect(selection.selectedIdList()).toEqual([firstId, lastId])
// L818
expect(selection.hasSelection()).toBe(false)
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L781　無法靜態確認 { fixture, host, clickButton } 的值

```ts
await renderCollection()
```

- L782　無法靜態確認 { selection } 的值

```ts
fixture.componentInstance
```

- L783　無法靜態確認 { send, getItemList } 的值

```ts
prepareMarquee(host)
```

- L798　無法靜態確認 cancel 的值

```ts
new DynamicDialogRef()
```

- L799　無法靜態確認 confirm 的值

```ts
new DynamicDialogRef()
```

- L800　無法靜態確認 open 的值

```ts
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValueOnce(cancel)
        .mockReturnValueOnce(confirm)
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L756　無法靜態確認 viewport 的值

```ts
host.querySelector<HTMLElement>(".archive-collection__viewport")!
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash afea3435b1bcf7ffc0e0f03aecc3cc81782ad7d2b9fbf07f4733ac7d59628b91 -->

<a id="case-c93ecabd18376cddb5379e2b0c17babc4d93d8068b40faea0408d61823836775"></a>

## gives file uploads priority without interfering with their drag events

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L821 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L755、L23、L19、L20、L21

### Mock 設定

```ts
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L834
expect(host.querySelector(".marquee-selection")).toBeTruthy()
// L836
expect(host.querySelector(".marquee-selection")).toBeNull()
// L837
expect(host.querySelector(".archive-collection__drop-overlay")).toBeTruthy()
// L840
expect(host.querySelector(".marquee-selection")).toBeNull()
// L842
expect(host.querySelector(".archive-collection__drop-overlay")).toBeNull()
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L822　無法靜態確認 { fixture, host } 的值

```ts
await renderCollection()
```

- L823　無法靜態確認 { viewport, send } 的值

```ts
prepareMarquee(host)
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L756　無法靜態確認 viewport 的值

```ts
host.querySelector<HTMLElement>(".archive-collection__viewport")!
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash 73cda405ed3176189693a431669ea7ff7408fb58877e80670c146130436ca5c9 -->

<a id="case-c9cce823f4d61d358e26ffba3199e1ddb23aa34a24d3ee74e6621b71f527be33"></a>

## selects newly rendered rows at a stationary edge with prefetch depth %i

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L845 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 845,
    "value": [
      0,
      2
    ]
  },
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L596、L755、L62、L19、L23、L20、L21

### Mock 設定

```ts
// L856
vi
            .spyOn(HTMLElement.prototype, "getBoundingClientRect")
            .mockImplementation(function (this: HTMLElement) {
                if (!this.hasAttribute("data-marquee-id")) return original.call(this);
                return new DOMRect(
                    20,
                    getItemList().indexOf(this) * 10 - viewport.scrollTop,
                    100,
                    9,
                );
            })
// L856
vi
            .spyOn(HTMLElement.prototype, "getBoundingClientRect")
// L883
measure.mockRestore()
// L611
query.mockClear()
// L612
query.mockImplementation(async ({ query }) => {
        const start = Number(query.cursor ?? 0);
        if (start === 30) await pending;
        const page = createPage(false);
        const item = page.data.archiveList[0];
        page.data.archiveList = idList.slice(start, start + 30).map((id) => ({
            ...item,
            archive: { ...item.archive, id, name: id },
            currentFileId: id,
        }));
        page.data.pagination = {
            total,
            pageSize: 30,
            hasPreviousPage: start > 0,
            previousCursor: start > 0 ? String(start - 30) : null,
            hasNextPage: start + 30 < total,
            nextCursor: start + 30 < total ? String(start + 30) : null,
        };
        return page;
    })
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L871
expect(selection.selectedCount()).toBe(31)
// L873
expect(getCursorList()).toEqual([null, "30"])
// L876
expect(
                host.querySelectorAll('entity-archive-list-item [aria-label="已選取"]'),
            ).toHaveLength(31)
// L881
expect(selection.hasSelection()).toBe(false)
// L640
expect(
                    fixture.componentInstance
                        .archiveList()
                        .map((item) => item.archive.id),
                ).toEqual(idList.slice(start, end))
// L645
expect(
                    host.querySelectorAll("entity-archive-card"),
                ).toHaveLength(end - start)
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L848　無法靜態確認 { fixture, host, expectRange, getCursorList, toolbar } 的值

```ts
await renderGrid(
            31,
            true,
            depth,
        )
```

- L853　無法靜態確認 { selection } 的值

```ts
fixture.componentInstance
```

- L854　無法靜態確認 { viewport, getItemList, send } 的值

```ts
prepareMarquee(host)
```

- L855　無法靜態確認 original 的值

```ts
HTMLElement.prototype.getBoundingClientRect
```

- L856　無法靜態確認 measure 的值

```ts
vi
            .spyOn(HTMLElement.prototype, "getBoundingClientRect")
            .mockImplementation(function (this: HTMLElement) {
                if (!this.hasAttribute("data-marquee-id")) return original.call(this);
                return new DOMRect(
                    20,
                    getItemList().indexOf(this) * 10 - viewport.scrollTop,
                    100,
                    9,
                );
            })
```

- L602　無法靜態確認 { fixture, host, query, clickButton } 的值

```ts
await renderCollection()
```

- L603　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L606　無法靜態確認 idList 的值

```ts
Array.from(
        { length: total },
        (_, index) =>
            firstId.slice(0, -12) + String(index + 1).padStart(12, "0"),
    )
```

- L613　無法靜態確認 start 的值

```ts
Number(query.cursor ?? 0)
```

- L615　無法靜態確認 page 的值

```ts
createPage(false)
```

- L616　無法靜態確認 item 的值

```ts
page.data.archiveList[0]
```

- L756　無法靜態確認 viewport 的值

```ts
host.querySelector<HTMLElement>(".archive-collection__viewport")!
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash af9b93c63c4cfaac6ae326e678a425df942d0d16195991ec3f460bfbf62bf5e5 -->

<a id="case-35e1aad10dcebfc79bf4168bc475b71543289c74e9d388c34df168187d07c4d1"></a>

## previews and moves a cross-page group in %s with one save

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L888 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 888,
    "value": [
      "grid",
      "list"
    ]
  },
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L19、L20、L23、L21

### Mock 設定

```ts
// L898
vi.fn()
// L904
order.mockResolvedValue({ orderedChildIdList: idList, collectionRevision: "8" })
// L905
query.mockImplementation(async ({ query }) => {
            const index = Number(query.cursor ?? 0);
            const page = createPage(index === 3);
            const item = page.data.archiveList[0];
            item.archive.id = item.archive.name = idList[index];
            page.data.pagination = {
                total: 4,
                pageSize: 1,
                hasNextPage: index < 3,
                nextCursor: index < 3 ? String(index + 1) : null,
                hasPreviousPage: index !== 0,
                previousCursor: index ? String(index - 1) : null,
            };
            return page;
        })
// L963
status.mockResolvedValueOnce({ status: "PENDING" })
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L922
expect(reorder.active()).toBe(false)
// L926
expect(query.mock.calls.slice(-4).map(([body]) => body.query.cursor)).toEqual([
            null,
            "1",
            "2",
            "3",
        ])
// L933
expect(previewList).toHaveLength(2)
// L939
expect(preview.rootNodes[0].textContent).toContain(firstId)
// L940
expect(preview.rootNodes[0].textContent).toContain("2 筆")
// L947
expect(click).not.toHaveBeenCalled()
// L958
expect(reorder.archiveList().map((item) => item.archive.id)).toEqual(idList)
// L962
expect(reorder.archiveList().map((item) => item.archive.id)).toEqual(expectedList)
// L965
expect(status).toHaveBeenCalledWith("order")
// L966
expect(reorder.saving()).toBe(true)
// L967
expect(reorder.active()).toBe(true)
// L971
expect(reorder.active()).toBe(false)
// L975
expect(save).toHaveBeenCalledExactlyOnceWith({
            parent: { type: "ARCHIVE", archiveId: parentId },
            expectedCollectionRevision: "8",
            orderedArchiveIdList: expectedList,
        })
// L980
expect(selection.selectedIdList()).toEqual([third, firstId])
// L981
expect(query.mock.calls.at(-1)?.[0].query.cursor).toBeNull()
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L892　無法靜態確認 { fixture, host, order, query, reorder, save, status, clickButton } 的值

```ts
await renderCollection()
```

- L893　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
            .query(By.directive(ArchiveCollectionToolbarComponent))
            .injector.get(ArchiveCollectionToolbarComponent)
```

- L897　無法靜態確認 { selection, archiveClick, archiveDoubleClick } 的值

```ts
fixture.componentInstance
```

- L898　無法靜態確認 click 的值

```ts
vi.fn()
```

- L901　無法靜態確認 third 的值

```ts
firstId.slice(0, -1) + "4"
```

- L902　無法靜態確認 fourth 的值

```ts
firstId.slice(0, -1) + "5"
```

- L903　無法靜態確認 idList 的值

```ts
[firstId, lastId, third, fourth]
```

- L906　無法靜態確認 index 的值

```ts
Number(query.cursor ?? 0)
```

- L907　無法靜態確認 page 的值

```ts
createPage(index === 3)
```

- L908　無法靜態確認 item 的值

```ts
page.data.archiveList[0]
```

- L932　無法靜態確認 previewList 的值

```ts
fixture.debugElement.queryAllNodes(By.directive(CdkDragPreview))
```

- L934　無法靜態確認 preview 的值

```ts
previewList[0].injector
            .get(CdkDragPreview)
            .templateRef.createEmbeddedView({})
```

- L944　無法靜態確認 article 的值

```ts
host.querySelector("article")!
```

- L948　無法靜態確認 list 的值

```ts
fixture.debugElement.query(By.css(".archive-collection__" + mode))
```

- L961　無法靜態確認 expectedList 的值

```ts
[lastId, fourth, firstId, third]
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash 80ae32a290382b530934153c9e4f844dcc9584ae7d95178b7200ffe395ad4925 -->

<a id="case-abac4842860466de31571c6ecd0e1780b1eea2a4db9df740fba465a04a3aa92a"></a>

## skips a no-op group drop, reversed edit and invalid indices

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L985 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L19、L20、L23、L21

### Mock 設定

```ts
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L998
expect(button.disabled).toBe(true)
// L1000
expect(save).not.toHaveBeenCalled()
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L986　無法靜態確認 { fixture, host, reorder, save } 的值

```ts
await renderCollection()
```

- L997　無法靜態確認 button 的值

```ts
host.querySelectorAll<HTMLButtonElement>("feature-reorder-archive button")[1]
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash 5e83c0b25a9a2fa962b35dcb4a537f88a4c7206d7939fea879de4286ddb33116 -->

<a id="case-c26b65b2e69c520c9e0a09931b0e28f50cb5c0651fc3c70eb758ac49802a5609"></a>

## rejects repeated cursors, incomplete totals and stale selection before editing

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L1003 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L23、L19、L20、L21

### Mock 設定

```ts
// L1005
query.mockResolvedValueOnce(createPage(false)).mockResolvedValueOnce(createPage(false))
// L1005
query.mockResolvedValueOnce(createPage(false))
// L1010
query.mockResolvedValueOnce(partial)
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L1007
expect(reorder.active()).toBe(false)
// L1012
expect(reorder.active()).toBe(false)
// L1016
expect(reorder.active()).toBe(false)
// L1017
expect(save).not.toHaveBeenCalled()
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L1004　無法靜態確認 { fixture, reorder, save, query } 的值

```ts
await renderCollection()
```

- L1008　無法靜態確認 partial 的值

```ts
createPage(false)
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash 1eedb47fca69fe60f02752c233d18fc193ac14e5c37d8a076cbd2873a7cc12cb -->

<a id="case-815a023114dd6c28d57224c0f4333d99a25e677de80b86070abe67af118b9278"></a>

## moves a marquee group in collection order and saves the complete draft

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L1020 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L19、L20、L755、L23、L21

### Mock 設定

```ts
// L1045
query.mockResolvedValue(page)
// L1046
order.mockResolvedValue({ collectionRevision: "11", orderedChildIdList: idList })
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L1030
expect(selection.selectedIdList()).toEqual([a])
// L1049
expect(reorder.active()).toBe(true)
// L1057
expect(selection.selectedIdList()).toEqual([a, c])
// L1067
expect(move(0, 3)).toEqual([b, d, a, c])
// L1068
expect(move(3, 0)).toEqual([a, c, b, d])
// L1069
expect(move(3, 2)).toEqual([a, c, d, b])
// L1070
expect(selection.selectedIdList()).toEqual([a, c])
// L1073
expect(save).toHaveBeenCalledWith({
            parent: { type: "ARCHIVE", archiveId: parentId },
            expectedCollectionRevision: "11",
            orderedArchiveIdList: [a, c, d, b],
        })
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L1021　無法靜態確認 { fixture, host, query, order, reorder, save, clickButton } 的值

```ts
await renderCollection()
```

- L1022　無法靜態確認 idList 的值

```ts
[firstId, lastId, firstId.slice(0, -1) + "4", firstId.slice(0, -1) + "5"]
```

- L1023　無法靜態確認 [a, b, c, d] 的值

```ts
idList
```

- L1024　無法靜態確認 { selection } 的值

```ts
fixture.componentInstance
```

- L1025　無法靜態確認 { send, getItemList } 的值

```ts
prepareMarquee(host)
```

- L1032　無法靜態確認 page 的值

```ts
createPage(true)
```

- L1033　無法靜態確認 item 的值

```ts
page.data.archiveList[0]
```

- L1058　無法靜態確認 drop 的值

```ts
fixture.debugElement.query(By.css(".archive-collection__grid"))
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L756　無法靜態確認 viewport 的值

```ts
host.querySelector<HTMLElement>(".archive-collection__viewport")!
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash f3c416d94d7dac109feb8698af163993894540de8cc822a1a967d29fe3912640 -->

<a id="case-cd8ba64f0e21cefe25d954b4446b07d63ccd3894e6adec3744e3329a0c5a3418"></a>

## adds existing children without selection and uses selected IDs for Add to

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L1081 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  },
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L21、L19、L20、L23

### Mock 設定

```ts
// L1083
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValue(new DynamicDialogRef())
// L1083
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L1086
expect(host.textContent).not.toContain("加入至…")
// L1089
expect(open).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
            inputValues: { target: { parent: { type: "ARCHIVE", archiveId: parentId } } },
        }),
    )
// L1098
expect(open).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
            inputValues: { target: { childArchiveIdList: [firstId, lastId] } },
        }),
    )
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L1082　無法靜態確認 { fixture, host, clickButton } 的值

```ts
await renderCollection()
```

- L1083　無法靜態確認 open 的值

```ts
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValue(new DynamicDialogRef())
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```

<!-- sourceHash c6f2da976e284af5bea72d33368a979e10cb7091ceada6cd813def6006c3a562 -->

<a id="case-ec06136a5e159eeae5b0a5326dab12544c2431a7f15e7f2d07f8157b829dd6a8"></a>

## limits F2 to a single selection and routes Delete through the standard confirmation

待分析 · frontend/src/widgets/archive-collection/ui/archive-collection.component.spec.ts#L1106 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "lastId",
    "line": 20,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "parentId",
    "line": 21,
    "value": "00000000-0000-4000-8000-000000000003"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L62、L19、L20、L21、L23

### Mock 設定

```ts
// L1110
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValue(ref)
// L1110
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
// L1113
vi.spyOn(window, "alert").mockImplementation(() => {})
// L1113
vi.spyOn(window, "alert")
// L1145
alert.mockRestore()
// L63
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
// L66
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
// L66
vi
        .fn()
// L69
vi.fn().mockResolvedValue({ workflowId: "order" })
// L69
vi.fn()
// L70
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L70
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L1121
expect(alert).not.toHaveBeenCalled()
// L1125
expect(alert).toHaveBeenCalledOnce()
// L1127
expect(open).not.toHaveBeenCalled()
// L1130
expect(open).toHaveBeenCalledExactlyOnceWith(
            DeleteArchiveDialogComponent,
            expect.objectContaining({
                inputValues: {
                    parent: { type: "ARCHIVE", archiveId: parentId },
                    archiveIdList: [firstId],
                },
            }),
        )
// L1140
expect(selection.selectedIdList()).toEqual([firstId])
// L1143
expect(selection.hasSelection()).toBe(false)
// L103
expect(host.querySelectorAll("entity-archive-card")).toHaveLength(1)
// L104
expect(reorder.canStart()).toBe(true)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L1107　無法靜態確認 { fixture } 的值

```ts
await renderCollection()
```

- L1108　無法靜態確認 { selection } 的值

```ts
fixture.componentInstance
```

- L1109　無法靜態確認 ref 的值

```ts
new DynamicDialogRef()
```

- L1110　無法靜態確認 open 的值

```ts
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValue(ref)
```

- L1113　無法靜態確認 alert 的值

```ts
vi.spyOn(window, "alert").mockImplementation(() => {})
```

- L63　無法靜態確認 query 的值

```ts
vi.fn(async ({ query }: PostApiV1ArchiveQueryBody) =>
        createPage(query.cursor === "next"),
    )
```

- L66　無法靜態確認 order 的值

```ts
vi
        .fn()
        .mockResolvedValue({ collectionRevision: "7", orderedChildIdList: [firstId, lastId] })
```

- L69　無法靜態確認 save 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "order" })
```

- L70　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L85　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ArchiveCollectionComponent)
```

- L88　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L90　無法靜態確認 toolbar 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveCollectionToolbarComponent))
        .injector.get(ArchiveCollectionToolbarComponent)
```

- L95　無法靜態確認 reorder 的值

```ts
fixture.debugElement
        .query(By.directive(ReorderArchiveComponent))
        .injector.get(ReorderArchiveComponent)
```

- L98　無法靜態確認 drop 的值

```ts
fixture.debugElement
        .query(By.directive(UploadDropDirective))
        .injector.get(UploadDropDirective)
```

- L107　無法靜態確認 button 的值

```ts
Array.from(host.querySelectorAll("button")).find(
            (item) =>
                item.textContent?.trim().startsWith(label) ||
                item.getAttribute("aria-label") === label,
        )
```

- L24　無法靜態確認 id 的值

```ts
last ? lastId : firstId
```
