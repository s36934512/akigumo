# frontend/src/features/add-archive-concept-pair/ui/add-archive-concept-pair-dialog.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 17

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
import { AddArchiveConceptPairDialogComponent } from "./add-archive-concept-pair-dialog.component"; // frontend/src/features/add-archive-concept-pair/ui/add-archive-concept-pair-dialog.component.ts
import { SelectStatementConceptComponent } from "./select-statement-concept/select-statement-concept.component"; // frontend/src/features/add-archive-concept-pair/ui/select-statement-concept/select-statement-concept.component.ts
import { SelectValueConceptComponent } from "./select-value-concept/select-value-concept.component"; // frontend/src/features/add-archive-concept-pair/ui/select-value-concept/select-value-concept.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 7da14580b0cdc4f512683a4d0b73e58cf7c943747830f7fc7a55df64a4f69316 -->

<a id="case-b9a5cde1ce1d90d7b1a259d636586ef7f6909b60dfd43b2e678891e48c32569b"></a>

## shares the initial list, rejects duplicate or malformed values and resets both selectors after adding a pair

待分析 · frontend/src/features/add-archive-concept-pair/ui/add-archive-concept-pair-dialog.component.spec.ts#L108 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "concept",
    "line": 19,
    "value": {
      "id": "00000000-0000-4000-8000-000000000003",
      "name": "Alpha",
      "description": null,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "version": 1,
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  },
  {
    "name": "workflowId",
    "line": 13,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "date",
    "line": 14,
    "value": "2026-01-01T00:00:00Z"
  },
  {
    "name": "archiveId",
    "line": 12,
    "value": "00000000-0000-4000-8000-000000000001"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L16、L13、L14、L12

### Mock 設定

```ts
// L17
vi.fn().mockResolvedValue({ workflowId })
// L17
vi.fn()
// L18
vi.fn()
// L30
vi.fn().mockResolvedValue({
        conceptList: [concept],
        pagination: {
            total: 1,
            pageSize: 30,
            page: 1,
            totalPage: 1,
            hasNextPage: false,
        },
    })
// L30
vi.fn()
// L48
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L111
expect(list).toHaveBeenCalledOnce()
// L115
expect(dialog.canAddPair()).toBe(false)
// L122
expect(value.newValueList()).toEqual([])
// L128
expect(dialog.canAddPair()).toBe(true)
// L132
expect(dialog.pairList()).toMatchObject([
        {
            statement: { name: "Author" },
            value: [
                { id: concept.id },
                { name: "Beta", metadata: { rank: 0 } },
            ],
        },
    ])
// L141
expect(statement.mode()).toBe("existing")
// L142
expect(value.hasSelection()).toBe(false)
// L143
expect(dialog.canAddPair()).toBe(false)
// L144
expect(dialog.canSubmit()).toBe(true)
// L146
expect(dialog.canSubmit()).toBe(false)
// L83
expect(
            fixture.debugElement
                .query(By.directive(SelectValueConceptComponent))
                ?.injector.get(SelectValueConceptComponent)
                .conceptList(),
        ).toHaveLength(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L110　無法靜態確認 { fixture, dialog, statement, value, concept, list } 的值

```ts
await renderPairDialog()
```

- L17　無法靜態確認 submit 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L18　無法靜態確認 submitted 的值

```ts
vi.fn()
```

- L30　無法靜態確認 list 的值

```ts
vi.fn().mockResolvedValue({
        conceptList: [concept],
        pagination: {
            total: 1,
            pageSize: 30,
            page: 1,
            totalPage: 1,
            hasNextPage: false,
        },
    })
```

- L75　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(
        AddArchiveConceptPairDialogComponent,
    )
```

- L79　無法靜態確認 dialog 的值

```ts
fixture.componentInstance
```

- L90　無法靜態確認 statement 的值

```ts
fixture.debugElement
        .query(By.directive(SelectStatementConceptComponent))
        .injector.get(SelectStatementConceptComponent)
```

- L93　無法靜態確認 value 的值

```ts
fixture.debugElement
        .query(By.directive(SelectValueConceptComponent))
        .injector.get(SelectValueConceptComponent)
```

<!-- sourceHash 61c31d16024b76f5edfadf082b233bba4e2a8fce99e0ba9d7df4f4b032fcf1b3 -->

<a id="case-fcb36af82ed21e472d1563d652a4e2fc4e0b5c1557b5a6ed7bbdad42cb96a9ec"></a>

## retains the draft on rejection and emits the accepted workflow id without sending UI labels

待分析 · frontend/src/features/add-archive-concept-pair/ui/add-archive-concept-pair-dialog.component.spec.ts#L149 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "concept",
    "line": 19,
    "value": {
      "id": "00000000-0000-4000-8000-000000000003",
      "name": "Alpha",
      "description": null,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "version": 1,
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  },
  {
    "name": "workflowId",
    "line": 13,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "archiveId",
    "line": 12,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "date",
    "line": 14,
    "value": "2026-01-01T00:00:00Z"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L16、L13、L12、L14

### Mock 設定

```ts
// L152
submit.mockRejectedValueOnce(new Error("offline"))
// L17
vi.fn().mockResolvedValue({ workflowId })
// L17
vi.fn()
// L18
vi.fn()
// L30
vi.fn().mockResolvedValue({
        conceptList: [concept],
        pagination: {
            total: 1,
            pageSize: 30,
            page: 1,
            totalPage: 1,
            hasNextPage: false,
        },
    })
// L30
vi.fn()
// L48
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L163
expect(
            fixture.nativeElement.querySelector('[role="alert"]')?.textContent,
        ).toContain("送出失敗")
// L167
expect(submitted).not.toHaveBeenCalled()
// L168
expect(dialog.canSubmit()).toBe(true)
// L171
expect(submitted).toHaveBeenCalledExactlyOnceWith(workflowId)
// L184
expect(submit.mock.calls).toEqual([[body], [body]])
// L185
expect(dialog.pairList()).toEqual([])
// L83
expect(
            fixture.debugElement
                .query(By.directive(SelectValueConceptComponent))
                ?.injector.get(SelectValueConceptComponent)
                .conceptList(),
        ).toHaveLength(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L151　無法靜態確認 { fixture, dialog, statement, value, concept, submit, submitted } 的值

```ts
await renderPairDialog()
```

- L173　無法靜態確認 body 的值

```ts
[
        {
            targetId: archiveId,
            pairList: [
                {
                    statement: { id: concept.id },
                    value: [{ name: "New", metadata: false }],
                },
            ],
        },
    ]
```

- L17　無法靜態確認 submit 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L18　無法靜態確認 submitted 的值

```ts
vi.fn()
```

- L30　無法靜態確認 list 的值

```ts
vi.fn().mockResolvedValue({
        conceptList: [concept],
        pagination: {
            total: 1,
            pageSize: 30,
            page: 1,
            totalPage: 1,
            hasNextPage: false,
        },
    })
```

- L75　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(
        AddArchiveConceptPairDialogComponent,
    )
```

- L79　無法靜態確認 dialog 的值

```ts
fixture.componentInstance
```

- L90　無法靜態確認 statement 的值

```ts
fixture.debugElement
        .query(By.directive(SelectStatementConceptComponent))
        .injector.get(SelectStatementConceptComponent)
```

- L93　無法靜態確認 value 的值

```ts
fixture.debugElement
        .query(By.directive(SelectValueConceptComponent))
        .injector.get(SelectValueConceptComponent)
```
