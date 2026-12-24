# frontend/src/pages/explorer/ui/explorer-page.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 24

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { Component, input, output } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import { provideRouter } from "@angular/router";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { ArchiveSync } from "#app/entities/archive"; // frontend/src/entities/archive/index.ts
import { injectDeleteArchiveMutation } from "#app/features/delete-archive"; // frontend/src/features/delete-archive/index.ts
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { SseBrokerService, type SseHandler } from "#app/shared/services/sse-broker.service"; // frontend/src/shared/services/sse-broker.service.ts
import { ArchiveCollectionComponent } from "#app/widgets/archive-collection"; // frontend/src/widgets/archive-collection/index.ts
import { ExplorerPageComponent } from "./explorer-page.component"; // frontend/src/pages/explorer/ui/explorer-page.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash af9b5fe402655815097f6daacf1aa43b5e2924fbe40b7cc703a6325130926275 -->

<a id="case-c82710489e526b76b9b418a67c743f2fcf3b55bafa5d80eddcebe13a2411cc3b"></a>

## keeps the panel on failure, unrelated deletion and acceptance until graph completion removes ROOT

待分析 · frontend/src/pages/explorer/ui/explorer-page.component.spec.ts#L110 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archive",
    "line": 32,
    "value": {
      "id": "00000000-0000-4000-8000-000000000001",
      "name": "Book",
      "type": "WORK",
      "status": "ACTIVE",
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "publishedDate": null,
      "description": null
    }
  },
  {
    "name": "id",
    "line": 22,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "otherId",
    "line": 23,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "series",
    "line": 25,
    "value": {
      "type": "ARCHIVE",
      "archiveId": "00000000-0000-4000-8000-000000000002",
      "name": "Series",
      "archiveType": "SERIES"
    }
  },
  {
    "name": "root",
    "line": 24,
    "value": {
      "type": "ROOT"
    }
  },
  {
    "name": "date",
    "line": 26,
    "value": "2026-01-01T00:00:00Z"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L28、L22、L23、L25、L24、L26、L15

### Mock 設定

```ts
// L113
requestDelete.mockRejectedValueOnce(new Error("failed"))
// L121
requestParents.mockResolvedValue({ parentList: [series] })
// L30
vi.fn().mockResolvedValue({ parentList: [root, series] })
// L30
vi.fn()
// L31
vi.fn().mockResolvedValue({ workflowId: "pending" })
// L31
vi.fn()
// L61
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L114
expect(deleteList([id])).rejects.toThrow("failed")
// L116
expect(panel()).not.toBeNull()
// L120
expect(panel()).not.toBeNull()
// L85
expect(host.querySelectorAll("nav a")).toHaveLength(2)
// L91
expect(panel()).toBeNull()
// L92
expect(document.querySelector("widget-archive-detail-panel")).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L112　無法靜態確認 { fixture, panel, requestParents, requestDelete, expectClosed, emitEvent, deleteList } 的值

```ts
await openExplorerPanel()
```

- L29　無法靜態確認 handlerMap 的值

```ts
new Map<string, SseHandler>()
```

- L30　無法靜態確認 requestParents 的值

```ts
vi.fn().mockResolvedValue({ parentList: [root, series] })
```

- L31　無法靜態確認 requestDelete 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "pending" })
```

- L43　無法靜態確認 client 的值

```ts
new QueryClient({ defaultOptions: { queries: { retry: false } } })
```

- L75　無法靜態確認 mutation 的值

```ts
TestBed.runInInjectionContext(injectDeleteArchiveMutation)
```

- L76　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ExplorerPageComponent)
```

- L82　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

<!-- sourceHash 0ed4ac7daa391e89268dd7679ff84a23cbcf22f36aa38d2cbb7984cd36ab106e -->

<a id="case-15c6f5ed68cf42b075a307d761fee023ca96c66e1b065a208a730a4e1e7f4f23"></a>

## closes the overlay after a batch removes the open placement

待分析 · frontend/src/pages/explorer/ui/explorer-page.component.spec.ts#L126 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archive",
    "line": 32,
    "value": {
      "id": "00000000-0000-4000-8000-000000000001",
      "name": "Book",
      "type": "WORK",
      "status": "ACTIVE",
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "publishedDate": null,
      "description": null
    }
  },
  {
    "name": "series",
    "line": 25,
    "value": {
      "type": "ARCHIVE",
      "archiveId": "00000000-0000-4000-8000-000000000002",
      "name": "Series",
      "archiveType": "SERIES"
    }
  },
  {
    "name": "otherId",
    "line": 23,
    "value": "00000000-0000-4000-8000-000000000002"
  },
  {
    "name": "id",
    "line": 22,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "root",
    "line": 24,
    "value": {
      "type": "ROOT"
    }
  },
  {
    "name": "date",
    "line": 26,
    "value": "2026-01-01T00:00:00Z"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L28、L25、L23、L22、L24、L26、L15

### Mock 設定

```ts
// L131
requestParents.mockResolvedValue({ parentList: [series] })
// L30
vi.fn().mockResolvedValue({ parentList: [root, series] })
// L30
vi.fn()
// L31
vi.fn().mockResolvedValue({ workflowId: "pending" })
// L31
vi.fn()
// L61
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L130
expect(panel()?.querySelector("aside")).toBeNull()
// L85
expect(host.querySelectorAll("nav a")).toHaveLength(2)
// L91
expect(panel()).toBeNull()
// L92
expect(document.querySelector("widget-archive-detail-panel")).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L127　無法靜態確認 { fixture, panel, requestParents, expectClosed, deleteList } 的值

```ts
await openExplorerPanel()
```

- L29　無法靜態確認 handlerMap 的值

```ts
new Map<string, SseHandler>()
```

- L30　無法靜態確認 requestParents 的值

```ts
vi.fn().mockResolvedValue({ parentList: [root, series] })
```

- L31　無法靜態確認 requestDelete 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "pending" })
```

- L43　無法靜態確認 client 的值

```ts
new QueryClient({ defaultOptions: { queries: { retry: false } } })
```

- L75　無法靜態確認 mutation 的值

```ts
TestBed.runInInjectionContext(injectDeleteArchiveMutation)
```

- L76　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ExplorerPageComponent)
```

- L82　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

<!-- sourceHash 20dd280e6fb258484796201237539358d06b5bd12b5cb689d1bf9ea09ebde731 -->

<a id="case-e3f6b0138ba019276879313c3965f56cf4fe7ed6eccbe8264dc4f93cbbd30979"></a>

## keeps ROOT when another placement disappears and closes on external archive deletion

待分析 · frontend/src/pages/explorer/ui/explorer-page.component.spec.ts#L136 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archive",
    "line": 32,
    "value": {
      "id": "00000000-0000-4000-8000-000000000001",
      "name": "Book",
      "type": "WORK",
      "status": "ACTIVE",
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "publishedDate": null,
      "description": null
    }
  },
  {
    "name": "root",
    "line": 24,
    "value": {
      "type": "ROOT"
    }
  },
  {
    "name": "id",
    "line": 22,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "date",
    "line": 26,
    "value": "2026-01-01T00:00:00Z"
  },
  {
    "name": "series",
    "line": 25,
    "value": {
      "type": "ARCHIVE",
      "archiveId": "00000000-0000-4000-8000-000000000002",
      "name": "Series",
      "archiveType": "SERIES"
    }
  },
  {
    "name": "otherId",
    "line": 23,
    "value": "00000000-0000-4000-8000-000000000002"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L28、L24、L22、L26、L25、L15、L23

### Mock 設定

```ts
// L139
requestParents.mockResolvedValue({ parentList: [root] })
// L30
vi.fn().mockResolvedValue({ parentList: [root, series] })
// L30
vi.fn()
// L31
vi.fn().mockResolvedValue({ workflowId: "pending" })
// L31
vi.fn()
// L61
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L143
expect(panel()?.querySelectorAll("nav a")).toHaveLength(1)
// L85
expect(host.querySelectorAll("nav a")).toHaveLength(2)
// L91
expect(panel()).toBeNull()
// L92
expect(document.querySelector("widget-archive-detail-panel")).toBeNull()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L138　無法靜態確認 { fixture, panel, requestParents, archive, expectClosed, emitEvent } 的值

```ts
await openExplorerPanel()
```

- L29　無法靜態確認 handlerMap 的值

```ts
new Map<string, SseHandler>()
```

- L30　無法靜態確認 requestParents 的值

```ts
vi.fn().mockResolvedValue({ parentList: [root, series] })
```

- L31　無法靜態確認 requestDelete 的值

```ts
vi.fn().mockResolvedValue({ workflowId: "pending" })
```

- L43　無法靜態確認 client 的值

```ts
new QueryClient({ defaultOptions: { queries: { retry: false } } })
```

- L75　無法靜態確認 mutation 的值

```ts
TestBed.runInInjectionContext(injectDeleteArchiveMutation)
```

- L76　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ExplorerPageComponent)
```

- L82　無法靜態確認 host 的值

```ts
fixture.nativeElement
```
