# frontend/src/app/app.routes.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　3 / 0 / 3 / 0 / 14

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　application routes

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { provideRouter, Router } from "@angular/router";
import { RouterTestingHarness } from "@angular/router/testing";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import type {
    GetApiV1StatisticsOverview200,
    PostApiV1ArchiveId200Item,
    PostApiV1ArchiveIdBody,
    PostApiV1ArchiveQuery200,
    PostApiV1ArchiveQueryBody,
} from "#app/shared/api/model"; // frontend/src/shared/api/model/index.ts
import { routes } from "./app.routes"; // frontend/src/app/app.routes.ts
```

### 共用前置與清理

```ts
// L94
beforeEach(() => {
        // jsdom 沒有 Archive 詳細頁的 TabList 使用的 ResizeObserver。
        vi.stubGlobal(
            "ResizeObserver",
            class implements ResizeObserver {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        );
    })
// L105
afterEach(() => {
        vi.unstubAllGlobals();
    })
```

<!-- sourceHash d8e7733253cd80af6178d4d0663049fdc6334d591825e4e3afdaa0e7953b4eb5 -->

<a id="case-46ee2cfabdcd80adcf3539faaf5b12ec7bc9e75e18d0e8da0044837769c4d36a"></a>

## application routes › redirects the root URL to the Explorer collection

待分析 · frontend/src/app/app.routes.spec.ts#L109 列 5

靜態擷取（static）　適用 hooks L94、L105

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 18,
    "value": "00000000-0000-4000-8000-000000000001"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L21、L18

### Mock 設定

```ts
// L96
vi.stubGlobal(
            "ResizeObserver",
            class implements ResizeObserver {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        )
// L22
vi.fn(
        async ({
            archiveId,
        }: PostApiV1ArchiveIdBody): Promise<PostApiV1ArchiveId200Item[]> => [
            {
                archive: {
                    id: archiveId,
                    name: archiveId === firstId ? "Book A" : "Book B",
                    type: "WORK",
                    status: "ACTIVE",
                    description: null,
                    publishedDate: null,
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    deletedAt: null,
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    )
// L43
vi
        .fn<
            (
                body: PostApiV1ArchiveQueryBody,
            ) => Promise<PostApiV1ArchiveQuery200>
        >()
        .mockResolvedValue({
            type: "LIST_ARCHIVE",
            data: {
                archiveList: [],
                pagination: {
                    total: 0,
                    pageSize: 30,
                    previousCursor: null,
                    nextCursor: null,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            },
        })
// L43
vi
        .fn<
            (
                body: PostApiV1ArchiveQueryBody,
            ) => Promise<PostApiV1ArchiveQuery200>
        >()
// L63
vi
        .fn<() => Promise<GetApiV1StatisticsOverview200>>()
        .mockResolvedValue({
            archive: { total: 0, deleted: 0, byType: [], byStatus: [] },
            file: { total: 0, deleted: 0, totalSize: "0", byMimeType: [] },
            concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
        })
// L63
vi
        .fn<() => Promise<GetApiV1StatisticsOverview200>>()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L114
expect(TestBed.inject(Router).url).toBe("/explorer")
// L115
expect(
            harness.routeNativeElement?.querySelector(
                "page-explorer widget-archive-collection",
            ),
        ).toBeInstanceOf(HTMLElement)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L112　無法靜態確認 harness 的值

```ts
await RouterTestingHarness.create("/")
```

- L22　無法靜態確認 getArchive 的值

```ts
vi.fn(
        async ({
            archiveId,
        }: PostApiV1ArchiveIdBody): Promise<PostApiV1ArchiveId200Item[]> => [
            {
                archive: {
                    id: archiveId,
                    name: archiveId === firstId ? "Book A" : "Book B",
                    type: "WORK",
                    status: "ACTIVE",
                    description: null,
                    publishedDate: null,
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    deletedAt: null,
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    )
```

- L43　無法靜態確認 queryArchive 的值

```ts
vi
        .fn<
            (
                body: PostApiV1ArchiveQueryBody,
            ) => Promise<PostApiV1ArchiveQuery200>
        >()
        .mockResolvedValue({
            type: "LIST_ARCHIVE",
            data: {
                archiveList: [],
                pagination: {
                    total: 0,
                    pageSize: 30,
                    previousCursor: null,
                    nextCursor: null,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            },
        })
```

- L63　無法靜態確認 getOverview 的值

```ts
vi
        .fn<() => Promise<GetApiV1StatisticsOverview200>>()
        .mockResolvedValue({
            archive: { total: 0, deleted: 0, byType: [], byStatus: [] },
            file: { total: 0, deleted: 0, totalSize: "0", byMimeType: [] },
            concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
        })
```

<!-- sourceHash 28a53147c4705f5ce1b917141666dd9c5100ae9f529c0f315953ebcdb37c6a70 -->

<a id="case-4aeaf7bc22fde5cc76aca365a8d2a4b297d6c2c481a83e08683ee32c842cc4fe"></a>

## application routes › updates the request and displayed archive when only archiveId changes

待分析 · frontend/src/app/app.routes.spec.ts#L122 列 5

靜態擷取（static）　適用 hooks L94、L105

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 18,
    "value": "00000000-0000-4000-8000-000000000001"
  },
  {
    "name": "secondId",
    "line": 19,
    "value": "00000000-0000-4000-8000-000000000002"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L21、L18、L19

### Mock 設定

```ts
// L96
vi.stubGlobal(
            "ResizeObserver",
            class implements ResizeObserver {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        )
// L22
vi.fn(
        async ({
            archiveId,
        }: PostApiV1ArchiveIdBody): Promise<PostApiV1ArchiveId200Item[]> => [
            {
                archive: {
                    id: archiveId,
                    name: archiveId === firstId ? "Book A" : "Book B",
                    type: "WORK",
                    status: "ACTIVE",
                    description: null,
                    publishedDate: null,
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    deletedAt: null,
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    )
// L43
vi
        .fn<
            (
                body: PostApiV1ArchiveQueryBody,
            ) => Promise<PostApiV1ArchiveQuery200>
        >()
        .mockResolvedValue({
            type: "LIST_ARCHIVE",
            data: {
                archiveList: [],
                pagination: {
                    total: 0,
                    pageSize: 30,
                    previousCursor: null,
                    nextCursor: null,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            },
        })
// L43
vi
        .fn<
            (
                body: PostApiV1ArchiveQueryBody,
            ) => Promise<PostApiV1ArchiveQuery200>
        >()
// L63
vi
        .fn<() => Promise<GetApiV1StatisticsOverview200>>()
        .mockResolvedValue({
            archive: { total: 0, deleted: 0, byType: [], byStatus: [] },
            file: { total: 0, deleted: 0, totalSize: "0", byMimeType: [] },
            concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
        })
// L63
vi
        .fn<() => Promise<GetApiV1StatisticsOverview200>>()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L130
expect(
                    harness.routeNativeElement
                        ?.querySelector("widget-archive-detail h1")
                        ?.textContent?.trim(),
                ).toBe(title)
// L141
expect(getArchive.mock.calls).toEqual([
            [{ archiveId: firstId }],
            [{ archiveId: secondId }],
        ])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L123　無法靜態確認 { getArchive } 的值

```ts
configureRoutes()
```

- L124　無法靜態確認 harness 的值

```ts
await RouterTestingHarness.create(
            `/archive/${firstId}`,
        )
```

- L22　無法靜態確認 getArchive 的值

```ts
vi.fn(
        async ({
            archiveId,
        }: PostApiV1ArchiveIdBody): Promise<PostApiV1ArchiveId200Item[]> => [
            {
                archive: {
                    id: archiveId,
                    name: archiveId === firstId ? "Book A" : "Book B",
                    type: "WORK",
                    status: "ACTIVE",
                    description: null,
                    publishedDate: null,
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    deletedAt: null,
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    )
```

- L43　無法靜態確認 queryArchive 的值

```ts
vi
        .fn<
            (
                body: PostApiV1ArchiveQueryBody,
            ) => Promise<PostApiV1ArchiveQuery200>
        >()
        .mockResolvedValue({
            type: "LIST_ARCHIVE",
            data: {
                archiveList: [],
                pagination: {
                    total: 0,
                    pageSize: 30,
                    previousCursor: null,
                    nextCursor: null,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            },
        })
```

- L63　無法靜態確認 getOverview 的值

```ts
vi
        .fn<() => Promise<GetApiV1StatisticsOverview200>>()
        .mockResolvedValue({
            archive: { total: 0, deleted: 0, byType: [], byStatus: [] },
            file: { total: 0, deleted: 0, totalSize: "0", byMimeType: [] },
            concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
        })
```

<!-- sourceHash 4de29dbc92cb36aba56d6b351d9cf68fd8b0acd7196c0e900cc6a96f87aabf91 -->

<a id="case-d74c91b5b7958502af1ee48073c0a52385bfe30aed8dcc503ba7d94aad34904c"></a>

## application routes › requests the overview exactly once on first entering the statistics page

待分析 · frontend/src/app/app.routes.spec.ts#L147 列 5

靜態擷取（static）　適用 hooks L94、L105

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "firstId",
    "line": 18,
    "value": "00000000-0000-4000-8000-000000000001"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L21、L18

### Mock 設定

```ts
// L96
vi.stubGlobal(
            "ResizeObserver",
            class implements ResizeObserver {
                observe() {}
                unobserve() {}
                disconnect() {}
            },
        )
// L22
vi.fn(
        async ({
            archiveId,
        }: PostApiV1ArchiveIdBody): Promise<PostApiV1ArchiveId200Item[]> => [
            {
                archive: {
                    id: archiveId,
                    name: archiveId === firstId ? "Book A" : "Book B",
                    type: "WORK",
                    status: "ACTIVE",
                    description: null,
                    publishedDate: null,
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    deletedAt: null,
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    )
// L43
vi
        .fn<
            (
                body: PostApiV1ArchiveQueryBody,
            ) => Promise<PostApiV1ArchiveQuery200>
        >()
        .mockResolvedValue({
            type: "LIST_ARCHIVE",
            data: {
                archiveList: [],
                pagination: {
                    total: 0,
                    pageSize: 30,
                    previousCursor: null,
                    nextCursor: null,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            },
        })
// L43
vi
        .fn<
            (
                body: PostApiV1ArchiveQueryBody,
            ) => Promise<PostApiV1ArchiveQuery200>
        >()
// L63
vi
        .fn<() => Promise<GetApiV1StatisticsOverview200>>()
        .mockResolvedValue({
            archive: { total: 0, deleted: 0, byType: [], byStatus: [] },
            file: { total: 0, deleted: 0, totalSize: "0", byMimeType: [] },
            concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
        })
// L63
vi
        .fn<() => Promise<GetApiV1StatisticsOverview200>>()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L151
expect(getOverview).not.toHaveBeenCalled()
// L157
expect(
                harness.routeNativeElement?.querySelector("page-statistics h2"),
            ).toBeInstanceOf(HTMLElement)
// L161
expect(getOverview).toHaveBeenCalledTimes(1)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L148　無法靜態確認 { getOverview } 的值

```ts
configureRoutes()
```

- L149　無法靜態確認 harness 的值

```ts
await RouterTestingHarness.create("/explorer")
```

- L22　無法靜態確認 getArchive 的值

```ts
vi.fn(
        async ({
            archiveId,
        }: PostApiV1ArchiveIdBody): Promise<PostApiV1ArchiveId200Item[]> => [
            {
                archive: {
                    id: archiveId,
                    name: archiveId === firstId ? "Book A" : "Book B",
                    type: "WORK",
                    status: "ACTIVE",
                    description: null,
                    publishedDate: null,
                    createdAt: "2026-01-01T00:00:00Z",
                    updatedAt: "2026-01-01T00:00:00Z",
                    deletedAt: null,
                },
                currentFileId: null,
                conceptList: [],
            },
        ],
    )
```

- L43　無法靜態確認 queryArchive 的值

```ts
vi
        .fn<
            (
                body: PostApiV1ArchiveQueryBody,
            ) => Promise<PostApiV1ArchiveQuery200>
        >()
        .mockResolvedValue({
            type: "LIST_ARCHIVE",
            data: {
                archiveList: [],
                pagination: {
                    total: 0,
                    pageSize: 30,
                    previousCursor: null,
                    nextCursor: null,
                    hasNextPage: false,
                    hasPreviousPage: false,
                },
            },
        })
```

- L63　無法靜態確認 getOverview 的值

```ts
vi
        .fn<() => Promise<GetApiV1StatisticsOverview200>>()
        .mockResolvedValue({
            archive: { total: 0, deleted: 0, byType: [], byStatus: [] },
            file: { total: 0, deleted: 0, totalSize: "0", byMimeType: [] },
            concept: { total: 0, deleted: 0, verified: 0, unverified: 0 },
        })
```
