# frontend/src/widgets/concept-set-editor/ui/concept-set-editor.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　4 / 0 / 4 / 0 / 52

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { SseBrokerService, type SseHandler } from "#app/shared/services/sse-broker.service"; // frontend/src/shared/services/sse-broker.service.ts
import { ConceptSetEditorComponent } from "./concept-set-editor.component"; // frontend/src/widgets/concept-set-editor/ui/concept-set-editor.component.ts
import { ConceptVennViewComponent } from "./concept-venn-view/concept-venn-view.component"; // frontend/src/widgets/concept-set-editor/ui/concept-venn-view/concept-venn-view.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash da3d963390641ad37d46916e6179d9fbfd687f308a6eca7d179a790691c633a3 -->

<a id="case-d49e29dfc978b07acda7358f48e9995e0527c12a6b99d79ee297eb3e9075c652"></a>

## blocks partial snapshots and empty submissions

待分析 · frontend/src/widgets/concept-set-editor/ui/concept-set-editor.component.spec.ts#L105 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "handlerList",
    "line": 51,
    "value": []
  },
  {
    "name": "base",
    "line": 16,
    "value": {
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "description": null
    }
  },
  {
    "name": "date",
    "line": 15,
    "value": "2026-01-01T00:00:00Z"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L43、L17、L11、L16、L15

### Mock 設定

```ts
// L48
vi.fn()
// L49
vi.fn().mockResolvedValue({ workflowId })
// L49
vi.fn()
// L50
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L50
vi.fn()
// L59
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L107
expect(host.textContent).toContain("無法完整載入")
// L110
expect(patch).not.toHaveBeenCalled()
// L92
expect(editor.loadState()).not.toBe("loading")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L106　無法靜態確認 { editor, host, patch } 的值

```ts
await renderEditor([detail(first, true)])
```

- L47　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L48　無法靜態確認 close 的值

```ts
vi.fn()
```

- L49　無法靜態確認 patch 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L50　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L86　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptSetEditorComponent)
```

- L87　無法靜態確認 editor 的值

```ts
fixture.componentInstance
```

- L94　無法靜態確認 store 的值

```ts
editor.store
```

- L95　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L97　無法靜態確認 button 的值

```ts
host.querySelector<HTMLButtonElement>(selector)
```

- L11　無法靜態確認 [first, second, a, b, c, d, workflowId] 的值

```ts
Array.from(
    { length: 7 },
    (_, index) => "00000000-0000-4000-8000-00000000000" + index,
)
```

<!-- sourceHash 68500b2af442eef348f6527144a7340683a7b5a9d370d4af6a2d727a3701db8f -->

<a id="case-1b5abf62657aa776494d3771e618468868df0143b01771346ba2f1bbe02e3dff"></a>

## shares the matrix selection and draft with all eight Venn targets and preserves hidden edits

待分析 · frontend/src/widgets/concept-set-editor/ui/concept-set-editor.component.spec.ts#L113 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "handlerList",
    "line": 51,
    "value": []
  },
  {
    "name": "base",
    "line": 16,
    "value": {
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "description": null
    }
  },
  {
    "name": "date",
    "line": 15,
    "value": "2026-01-01T00:00:00Z"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L43、L11、L17、L16、L15

### Mock 設定

```ts
// L48
vi.fn()
// L49
vi.fn().mockResolvedValue({ workflowId })
// L49
vi.fn()
// L50
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L50
vi.fn()
// L59
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L115
expect(store.archiveIdList()).toEqual([first, second])
// L116
expect(store.original().get(second)?.has(a)).toBe(false)
// L121
expect(store.summary().removed).toBe(1)
// L124
expect(store.changeList()).toEqual([])
// L127
expect(host.querySelector<HTMLInputElement>("thead input")?.indeterminate).toBe(true)
// L130
expect(store.regionList()[0]).toEqual(new Set([first, second]))
// L132
expect(store.regionList()[1].size).toBe(2)
// L137
expect(host.querySelectorAll("svg g[role=button]")).toHaveLength(8)
// L142
expect(view.dragIdList()).toEqual([first, second])
// L144
expect(store.regionList()[7].size).toBe(2)
// L146
expect(store.regionList()[1].size).toBe(2)
// L150
expect(store.activeView()).toBe("matrix")
// L152
expect(store.canUseVenn()).toBe(true)
// L153
expect(store.activeView()).toBe("matrix")
// L154
expect(store.summary().conceptMap.get(c)?.added).toBe(2)
// L155
expect(store.selection.selectedCount()).toBe(2)
// L157
expect(store.summary().conceptMap.has(c)).toBe(false)
// L160
expect(store.draft().get(first)?.has(c)).toBe(true)
// L162
expect(store.canUndo()).toBe(false)
// L163
expect(store.canRedo()).toBe(false)
// L164
expect(store.changeList()).toEqual([])
// L165
expect(patch).not.toHaveBeenCalled()
// L92
expect(editor.loadState()).not.toBe("loading")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L114　無法靜態確認 { store, fixture, host, click, patch } 的值

```ts
await renderEditor()
```

- L138　無法靜態確認 view 的值

```ts
fixture.debugElement.query(
        By.directive(ConceptVennViewComponent),
    ).componentInstance
```

- L47　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L48　無法靜態確認 close 的值

```ts
vi.fn()
```

- L49　無法靜態確認 patch 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L50　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L86　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptSetEditorComponent)
```

- L87　無法靜態確認 editor 的值

```ts
fixture.componentInstance
```

- L94　無法靜態確認 store 的值

```ts
editor.store
```

- L95　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L97　無法靜態確認 button 的值

```ts
host.querySelector<HTMLButtonElement>(selector)
```

- L11　無法靜態確認 [first, second, a, b, c, d, workflowId] 的值

```ts
Array.from(
    { length: 7 },
    (_, index) => "00000000-0000-4000-8000-00000000000" + index,
)
```

<!-- sourceHash 96b3241b61ae4a693472a255647e472d12e7d18bb3d5ce7b842ee2f6cca15593 -->

<a id="case-56b0604fcb1073e09be05d04ca675cae8431e22ae3a0e6dd382d68ecf9fefd57"></a>

## keeps column scope independent of filters and rendered rows, and confirms discards

待分析 · frontend/src/widgets/concept-set-editor/ui/concept-set-editor.component.spec.ts#L168 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "handlerList",
    "line": 51,
    "value": []
  },
  {
    "name": "base",
    "line": 16,
    "value": {
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "description": null
    }
  },
  {
    "name": "date",
    "line": 15,
    "value": "2026-01-01T00:00:00Z"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L43、L17、L11、L16、L15

### Mock 設定

```ts
// L197
vi
        .spyOn(window, "confirm")
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(true)
// L197
vi
        .spyOn(window, "confirm")
        .mockReturnValueOnce(false)
// L197
vi
        .spyOn(window, "confirm")
// L205
confirm.mockRestore()
// L48
vi.fn()
// L49
vi.fn().mockResolvedValue({ workflowId })
// L49
vi.fn()
// L50
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L50
vi.fn()
// L59
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L178
expect(host.querySelectorAll("tbody th").length).toBeLessThan(100)
// L187
expect(store.changeList().map((change) => change.archiveId)).toEqual(["99"])
// L191
expect(store.summary().added).toBe(99)
// L192
expect(host.textContent).toContain("沒有符合條件")
// L196
expect(host.textContent).toContain("已移出視圖，仍將提交")
// L202
expect(close).not.toHaveBeenCalled()
// L204
expect(close).toHaveBeenCalledTimes(1)
// L92
expect(editor.loadState()).not.toBe("loading")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L169　無法靜態確認 idList 的值

```ts
Array.from({ length: 100 }, (_, index) => String(index))
```

- L170　無法靜態確認 { store, fixture, editor, host, click, close } 的值

```ts
await renderEditor(
        idList.map((id) => detail(id, id === "99")),
        idList,
    )
```

- L180　無法靜態確認 select 的值

```ts
host.querySelector<HTMLSelectElement>('select[aria-label="' + label + '"]')!
```

- L197　無法靜態確認 confirm 的值

```ts
vi
        .spyOn(window, "confirm")
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(true)
```

- L47　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L48　無法靜態確認 close 的值

```ts
vi.fn()
```

- L49　無法靜態確認 patch 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L50　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L86　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptSetEditorComponent)
```

- L87　無法靜態確認 editor 的值

```ts
fixture.componentInstance
```

- L94　無法靜態確認 store 的值

```ts
editor.store
```

- L95　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L97　無法靜態確認 button 的值

```ts
host.querySelector<HTMLButtonElement>(selector)
```

- L11　無法靜態確認 [first, second, a, b, c, d, workflowId] 的值

```ts
Array.from(
    { length: 7 },
    (_, index) => "00000000-0000-4000-8000-00000000000" + index,
)
```

<!-- sourceHash 5e9288a23718940a620754c45c49a1af8f2b4a77987a8095b54e72568671d3ad -->

<a id="case-1798d707506b424f20d8d04e15a5c7931f3e80073cc4981d01a1c1b28adcc0c1"></a>

## retains failed drafts and resumes the accepted workflow without resubmitting

待分析 · frontend/src/widgets/concept-set-editor/ui/concept-set-editor.component.spec.ts#L208 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "countKey",
    "line": 213,
    "value": [
      "archive",
      "collection",
      {
        "include": {
          "conceptCount": true
        }
      }
    ]
  },
  {
    "name": "handlerList",
    "line": 51,
    "value": []
  },
  {
    "name": "base",
    "line": 16,
    "value": {
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "description": null
    }
  },
  {
    "name": "date",
    "line": 15,
    "value": "2026-01-01T00:00:00Z"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L43、L11、L17、L16、L15

### Mock 設定

```ts
// L220
patch.mockRejectedValueOnce(new Error("network"))
// L223
status.mockResolvedValueOnce({ status: "FAILED" })
// L227
status.mockResolvedValueOnce({ status: "PENDING" }).mockRejectedValueOnce(new Error("offline"))
// L227
status.mockResolvedValueOnce({ status: "PENDING" })
// L48
vi.fn()
// L49
vi.fn().mockResolvedValue({ workflowId })
// L49
vi.fn()
// L50
vi.fn().mockResolvedValue({ status: "SUCCESS" })
// L50
vi.fn()
// L59
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L217
expect(patch).not.toHaveBeenCalled()
// L222
expect(store.submission()).toBe("failed")
// L225
expect(store.workflowId()).toBeNull()
// L226
expect(store.summary().removed).toBe(1)
// L229
expect(store.submission()).toBe("pending")
// L231
expect(store.summary().removed).toBe(1)
// L232
expect(close).not.toHaveBeenCalled()
// L234
expect(store.submission()).toBe("unknown")
// L235
expect(client.getQueryState(detailKey)?.isInvalidated).toBe(false)
// L236
expect(patch).toHaveBeenLastCalledWith({
        changeList: [{ archiveId: first, addConceptIdList: [], removeConceptIdList: [a] }],
    })
// L240
expect(patch).toHaveBeenCalledTimes(3)
// L241
expect(status).toHaveBeenLastCalledWith(workflowId)
// L242
expect(close).toHaveBeenCalledWith({ submitted: true })
// L244
expect(client.getQueryState(key)?.isInvalidated).toBe(true)
// L245
expect(client.getQueryState(unrelatedKey)?.isInvalidated).toBe(false)
// L252
expect(client.getQueryState(detailKey)?.isInvalidated).toBe(false)
// L92
expect(editor.loadState()).not.toBe("loading")
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L209　無法靜態確認 { editor, store, client, patch, status, close, handlerList } 的值

```ts
await renderEditor()
```

- L210　無法靜態確認 detailKey 的值

```ts
["archive", "detail", first]
```

- L211　無法靜態確認 relatedKey 的值

```ts
["concept", "relationship", a]
```

- L212　無法靜態確認 unrelatedKey 的值

```ts
["archive", "detail", second]
```

- L228　無法靜態確認 pending 的值

```ts
editor.applyChanges()
```

- L47　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L48　無法靜態確認 close 的值

```ts
vi.fn()
```

- L49　無法靜態確認 patch 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L50　無法靜態確認 status 的值

```ts
vi.fn().mockResolvedValue({ status: "SUCCESS" })
```

- L86　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptSetEditorComponent)
```

- L87　無法靜態確認 editor 的值

```ts
fixture.componentInstance
```

- L94　無法靜態確認 store 的值

```ts
editor.store
```

- L95　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L97　無法靜態確認 button 的值

```ts
host.querySelector<HTMLButtonElement>(selector)
```

- L11　無法靜態確認 [first, second, a, b, c, d, workflowId] 的值

```ts
Array.from(
    { length: 7 },
    (_, index) => "00000000-0000-4000-8000-00000000000" + index,
)
```
