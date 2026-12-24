# frontend/src/pages/concept/ui/concept-page.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　5 / 0 / 5 / 0 / 58

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { Component, input, output } from "@angular/core";
import { TestBed } from "@angular/core/testing";
import { By } from "@angular/platform-browser";
import {
    ActivatedRoute,
    convertToParamMap,
    provideRouter,
    Router,
} from "@angular/router";
import { DialogService } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { BehaviorSubject } from "rxjs";
import { vi } from "vitest";
import {
    conceptRelationshipQueryKey,
    type RelationshipEntityReference,
} from "#app/entities/concept"; // frontend/src/entities/concept/index.ts
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { ArchiveDetailPanelComponent } from "#app/widgets/archive-detail"; // frontend/src/widgets/archive-detail/index.ts
import { ConceptExplorerComponent } from "#app/widgets/concept-explorer"; // frontend/src/widgets/concept-explorer/index.ts
import { ConceptGraphComponent } from "./concept-graph/concept-graph.component"; // frontend/src/pages/concept/ui/concept-graph/concept-graph.component.ts
import { ConceptPageComponent } from "./concept-page.component"; // frontend/src/pages/concept/ui/concept-page.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash df5a626ccca9e4a553599d573555852ed21dd3e72e51c2ce96850ec28765fbdf -->

<a id="case-d326aaf84341d446d58b0d19b2ed8c266623010533441b4e0a6579e7fb4e9c42"></a>

## keeps both graphs and their data when switching between same-id Archive and Concept panels and closing

待分析 · frontend/src/pages/concept/ui/concept-page.component.spec.ts#L175 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archive",
    "line": 217,
    "value": {
      "entityType": "ARCHIVE",
      "id": "a"
    }
  },
  {
    "name": "pagination",
    "line": 39,
    "value": {
      "page": 1,
      "pageSize": 30,
      "total": 1,
      "totalPage": 1,
      "hasNextPage": false
    }
  },
  {
    "name": "concept",
    "line": 46,
    "value": {
      "id": "a",
      "name": "Alpha",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  },
  {
    "name": "group",
    "line": 99,
    "value": {
      "nodeList": [
        {
          "id": "a",
          "name": "Alpha",
          "description": null,
          "version": 1,
          "createdAt": "2026-01-01T00:00:00Z",
          "updatedAt": "2026-01-01T00:00:00Z",
          "deletedAt": null,
          "verifiedAt": null,
          "verifiedBy": null
        }
      ],
      "pagination": {
        "page": 1,
        "pageSize": 30,
        "total": 1,
        "totalPage": 1,
        "hasNextPage": false
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L35、L26

### Mock 設定

```ts
// L57
vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    )
// L81
vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ])
// L98
vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }))
// L100
vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    )
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L193
expect(getGraph("page-concept-graph").elements()).toMatchObject({
            nodes: [{ data: { id: "CONCEPT:a" } }],
        })
// L204
expect(main.elements()).toMatchObject({
            nodes: [
                { data: { id: "CONCEPT:a" } },
                { data: { id: "CONCEPT:b" } },
            ],
        })
// L213
expect(relationshipElements).toMatchObject({
        nodes: [{ data: { id: "CONCEPT:a" } }, { data: { id: "ARCHIVE:a" } }],
    })
// L220
expect(host.querySelector("page-concept-detail")).toBeNull()
// L224
expect(panel.parent()).toBeUndefined()
// L225
expect(getArchive).toHaveBeenCalledExactlyOnceWith({ archiveId: "a" })
// L226
expect(getParents).toHaveBeenCalledExactlyOnceWith({ archiveId: "a" })
// L227
expect(host.querySelector("aside nav")?.textContent).toContain("ROOT")
// L228
expect(host.querySelector("aside")?.textContent).not.toContain("刪除")
// L229
expect(relationship.selectedNode()).toEqual(archive)
// L232
expect(host.querySelector("widget-archive-detail-panel")).toBeNull()
// L233
expect(relationship.selectedNode()).toBeNull()
// L239
expect(host.querySelector("widget-archive-detail-panel")).toBeNull()
// L244
expect(host.querySelector("page-concept-detail")).toBeNull()
// L245
expect(getGraph("page-concept-graph")).toBe(main)
// L246
expect(getGraph("aside")).toBe(relationship)
// L247
expect(main.elements()).toBe(mainElements)
// L248
expect(relationship.elements()).toBe(relationshipElements)
// L249
expect(getRelationship).toHaveBeenCalledOnce()
// L250
expect(resolve).toHaveBeenCalledTimes(2)
// L251
expect(resolve).toHaveBeenLastCalledWith({
        operation: "NEIGHBORS",
        conceptId: "a",
        cursor: "next",
    })
// L159
expect(
                host.querySelector("aside header h2")?.textContent?.trim(),
            ).toBe(title)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L184　無法靜態確認 {         fixture,         host,         getRelationship,         getArchive,         getParents,         resolve,         waitForTitle,     } 的值

```ts
renderPage()
```

- L197　無法靜態確認 main 的值

```ts
getGraph("page-concept-graph")
```

- L198　無法靜態確認 relationship 的值

```ts
getGraph("aside")
```

- L211　無法靜態確認 mainElements 的值

```ts
main.elements()
```

- L212　無法靜態確認 relationshipElements 的值

```ts
relationship.elements()
```

- L221　無法靜態確認 panel 的值

```ts
fixture.debugElement
        .query(By.directive(ArchiveDetailPanelComponent))
        .injector.get(ArchiveDetailPanelComponent)
```

- L36　無法靜態確認 queryParamMap 的值

```ts
new BehaviorSubject(
        convertToParamMap({ conceptId: "a" }),
    )
```

- L57　無法靜態確認 getRelationship 的值

```ts
vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    )
```

- L81　無法靜態確認 getArchive 的值

```ts
vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ])
```

- L98　無法靜態確認 getParents 的值

```ts
vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }))
```

- L100　無法靜態確認 resolve 的值

```ts
vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    )
```

- L147　無法靜態確認 graphOverride 的值

```ts
{
        remove: { imports: [ConceptExplorerComponent] },
        add: { imports: [TestGraph] },
    }
```

- L153　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptPageComponent)
```

- L155　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

<!-- sourceHash 1a7ca93533f378ea88de0f3469c50743cf348388ce056ce0179cabdc70d79a62 -->

<a id="case-436dd586c897b4637852135d55c1c0a3fbcb6b8224a1ea44915355385b86aea2"></a>

## shows each Concept statement once with its actual roles and follows the selected KEY

待分析 · frontend/src/pages/concept/ui/concept-page.component.spec.ts#L258 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "pagination",
    "line": 39,
    "value": {
      "page": 1,
      "pageSize": 30,
      "total": 1,
      "totalPage": 1,
      "hasNextPage": false
    }
  },
  {
    "name": "concept",
    "line": 46,
    "value": {
      "id": "a",
      "name": "Alpha",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  },
  {
    "name": "group",
    "line": 99,
    "value": {
      "nodeList": [
        {
          "id": "a",
          "name": "Alpha",
          "description": null,
          "version": 1,
          "createdAt": "2026-01-01T00:00:00Z",
          "updatedAt": "2026-01-01T00:00:00Z",
          "deletedAt": null,
          "verifiedAt": null,
          "verifiedBy": null
        }
      ],
      "pagination": {
        "page": 1,
        "pageSize": 30,
        "total": 1,
        "totalPage": 1,
        "hasNextPage": false
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L35、L26

### Mock 設定

```ts
// L315
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValue(null)
// L315
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
// L365
open.mockRestore()
// L57
vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    )
// L81
vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ])
// L98
vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }))
// L100
vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    )
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L302
expect(rowList()).toHaveLength(4)
// L304
expect(
        Array.from(rowList(), (row) => row.textContent?.replace(/\s/g, "")),
    ).toEqual([
        expect.stringMatching(/^SUBJECT.*Alpha→Key→Beta/),
        expect.stringMatching(/^VALUE.*Beta→Key→Alpha/),
        expect.stringMatching(/^KEY.*Beta→Alpha→Key/),
        expect.stringMatching(/^等價Concept的關聯Beta→Key→Key/),
    ])
// L312
expect(getRelationship).toHaveBeenCalledOnce()
// L314
expect(group.querySelectorAll("input")).toHaveLength(3)
// L319
expect(open).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
            inputValues: expect.objectContaining({
                appendTo: expect.objectContaining({
                    id: "1",
                    key: { id: "k", name: "Key" },
                }),
            }),
        }),
    )
// L333
expect(open).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
            inputValues: expect.objectContaining({
                statement: expect.objectContaining({
                    id: "1",
                    valueList: [{ id: "c", name: "Gamma" }],
                }),
            }),
        }),
    )
// L350
expect(open).toHaveBeenLastCalledWith(
        expect.anything(),
        expect.objectContaining({
            inputValues: expect.objectContaining({
                remove: true,
                statement: expect.objectContaining({
                    id: "1",
                    valueList: [
                        { id: "b", name: "Beta" },
                        { id: "d", name: "Delta" },
                    ],
                }),
            }),
        }),
    )
// L371
expect(getRelationship).toHaveBeenLastCalledWith({ conceptId: "k" })
// L159
expect(
                host.querySelector("aside header h2")?.textContent?.trim(),
            ).toBe(title)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L259　無法靜態確認 { fixture, host, waitForTitle, getRelationship } 的值

```ts
renderPage()
```

- L261　無法靜態確認 response 的值

```ts
await getRelationship.mock.results[0].value
```

- L313　無法靜態確認 group 的值

```ts
rowList()[0]
```

- L315　無法靜態確認 open 的值

```ts
vi
        .spyOn(fixture.debugElement.injector.get(DialogService), "open")
        .mockReturnValue(null)
```

- L366　無法靜態確認 keyButton 的值

```ts
Array.from(rowList()[0].querySelectorAll("button")).find(
        (button) => button.textContent?.trim() === "Key",
    )
```

- L36　無法靜態確認 queryParamMap 的值

```ts
new BehaviorSubject(
        convertToParamMap({ conceptId: "a" }),
    )
```

- L57　無法靜態確認 getRelationship 的值

```ts
vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    )
```

- L81　無法靜態確認 getArchive 的值

```ts
vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ])
```

- L98　無法靜態確認 getParents 的值

```ts
vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }))
```

- L100　無法靜態確認 resolve 的值

```ts
vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    )
```

- L147　無法靜態確認 graphOverride 的值

```ts
{
        remove: { imports: [ConceptExplorerComponent] },
        add: { imports: [TestGraph] },
    }
```

- L153　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptPageComponent)
```

- L155　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

<!-- sourceHash 1db3088da86054d56887e8be13c4f231a73f3c45db6828e945c5d0e822547bec -->

<a id="case-d75c29f6733afeefdfd73b1cb62967bbeddc14108c08686226146bc0fa15d610"></a>

## routes Archive double clicks and opens middle clicks in a new tab without changing selection

待分析 · frontend/src/pages/concept/ui/concept-page.component.spec.ts#L375 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "archive",
    "line": 383,
    "value": {
      "entityType": "ARCHIVE",
      "id": "a"
    }
  },
  {
    "name": "concept",
    "line": 384,
    "value": {
      "entityType": "CONCEPT",
      "id": "a"
    }
  },
  {
    "name": "pagination",
    "line": 39,
    "value": {
      "page": 1,
      "pageSize": 30,
      "total": 1,
      "totalPage": 1,
      "hasNextPage": false
    }
  },
  {
    "name": "concept",
    "line": 46,
    "value": {
      "id": "a",
      "name": "Alpha",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  },
  {
    "name": "group",
    "line": 99,
    "value": {
      "nodeList": [
        {
          "id": "a",
          "name": "Alpha",
          "description": null,
          "version": 1,
          "createdAt": "2026-01-01T00:00:00Z",
          "updatedAt": "2026-01-01T00:00:00Z",
          "deletedAt": null,
          "verifiedAt": null,
          "verifiedBy": null
        }
      ],
      "pagination": {
        "page": 1,
        "pageSize": 30,
        "total": 1,
        "totalPage": 1,
        "hasNextPage": false
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L35、L26

### Mock 設定

```ts
// L382
vi.spyOn(window, "open").mockReturnValue(null)
// L382
vi.spyOn(window, "open")
// L398
open.mockRestore()
// L57
vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    )
// L81
vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ])
// L98
vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }))
// L100
vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    )
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L388
expect(open).toHaveBeenCalledExactlyOnceWith(
        "/archive/a",
        "_blank",
        "noopener,noreferrer",
    )
// L393
expect(graph.selectedNode()).toEqual(concept)
// L394
expect(router.url).toBe("/")
// L396
expect(router.url).toBe("/archive/a")
// L397
expect(getArchive).not.toHaveBeenCalled()
// L159
expect(
                host.querySelector("aside header h2")?.textContent?.trim(),
            ).toBe(title)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L376　無法靜態確認 { fixture, waitForTitle, getArchive } 的值

```ts
renderPage()
```

- L378　無法靜態確認 graph 的值

```ts
fixture.debugElement
        .query(By.directive(TestGraph))
        .injector.get(TestGraph)
```

- L381　無法靜態確認 router 的值

```ts
TestBed.inject(Router)
```

- L382　無法靜態確認 open 的值

```ts
vi.spyOn(window, "open").mockReturnValue(null)
```

- L36　無法靜態確認 queryParamMap 的值

```ts
new BehaviorSubject(
        convertToParamMap({ conceptId: "a" }),
    )
```

- L57　無法靜態確認 getRelationship 的值

```ts
vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    )
```

- L81　無法靜態確認 getArchive 的值

```ts
vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ])
```

- L98　無法靜態確認 getParents 的值

```ts
vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }))
```

- L100　無法靜態確認 resolve 的值

```ts
vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    )
```

- L147　無法靜態確認 graphOverride 的值

```ts
{
        remove: { imports: [ConceptExplorerComponent] },
        add: { imports: [TestGraph] },
    }
```

- L153　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptPageComponent)
```

- L155　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

<!-- sourceHash dbd5fff9c974270af2f17b59ce0cd29609eb3647cf58fd38524a66c80cac76d3 -->

<a id="case-3217bcd84b0e2387bf657275ab4526c50b6e7fba553b46ba9a9daa87e1e93f4b"></a>

## keeps a single selection across deep links, local toggles and deleted concepts

待分析 · frontend/src/pages/concept/ui/concept-page.component.spec.ts#L401 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "pagination",
    "line": 39,
    "value": {
      "page": 1,
      "pageSize": 30,
      "total": 1,
      "totalPage": 1,
      "hasNextPage": false
    }
  },
  {
    "name": "concept",
    "line": 46,
    "value": {
      "id": "a",
      "name": "Alpha",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  },
  {
    "name": "group",
    "line": 99,
    "value": {
      "nodeList": [
        {
          "id": "a",
          "name": "Alpha",
          "description": null,
          "version": 1,
          "createdAt": "2026-01-01T00:00:00Z",
          "updatedAt": "2026-01-01T00:00:00Z",
          "deletedAt": null,
          "verifiedAt": null,
          "verifiedBy": null
        }
      ],
      "pagination": {
        "page": 1,
        "pageSize": 30,
        "total": 1,
        "totalPage": 1,
        "hasNextPage": false
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L35、L26

### Mock 設定

```ts
// L57
vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    )
// L81
vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ])
// L98
vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }))
// L100
vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    )
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L411
expect(resolve).not.toHaveBeenCalled()
// L414
expect(host.querySelector("page-concept-detail")).toBeNull()
// L420
expect(host.querySelector("page-concept-detail")).toBeNull()
// L422
expect(getRelationship.mock.calls.map(([body]) => body.conceptId)).toEqual([
        "a",
        "b",
        "deleted",
    ])
// L159
expect(
                host.querySelector("aside header h2")?.textContent?.trim(),
            ).toBe(title)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L409　無法靜態確認 {         queryParamMap,         fixture,         host,         getRelationship,         resolve,         waitForTitle,     } 的值

```ts
renderPage()
```

- L36　無法靜態確認 queryParamMap 的值

```ts
new BehaviorSubject(
        convertToParamMap({ conceptId: "a" }),
    )
```

- L57　無法靜態確認 getRelationship 的值

```ts
vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    )
```

- L81　無法靜態確認 getArchive 的值

```ts
vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ])
```

- L98　無法靜態確認 getParents 的值

```ts
vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }))
```

- L100　無法靜態確認 resolve 的值

```ts
vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    )
```

- L147　無法靜態確認 graphOverride 的值

```ts
{
        remove: { imports: [ConceptExplorerComponent] },
        add: { imports: [TestGraph] },
    }
```

- L153　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptPageComponent)
```

- L155　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

<!-- sourceHash dd658fa4c50b07d2021d38e9da12e5711c5b78524ca03bab13f0fbcf6aabf3fe -->

<a id="case-09212d994ed952ace79c84cc7b50a79bf893c837871f80ff3baa83f394314956"></a>

## loads neighbors only in graph mode and returns to the root without a second detail query

待分析 · frontend/src/pages/concept/ui/concept-page.component.spec.ts#L429 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "pagination",
    "line": 39,
    "value": {
      "page": 1,
      "pageSize": 30,
      "total": 1,
      "totalPage": 1,
      "hasNextPage": false
    }
  },
  {
    "name": "concept",
    "line": 46,
    "value": {
      "id": "a",
      "name": "Alpha",
      "description": null,
      "version": 1,
      "createdAt": "2026-01-01T00:00:00Z",
      "updatedAt": "2026-01-01T00:00:00Z",
      "deletedAt": null,
      "verifiedAt": null,
      "verifiedBy": null
    }
  },
  {
    "name": "group",
    "line": 99,
    "value": {
      "nodeList": [
        {
          "id": "a",
          "name": "Alpha",
          "description": null,
          "version": 1,
          "createdAt": "2026-01-01T00:00:00Z",
          "updatedAt": "2026-01-01T00:00:00Z",
          "deletedAt": null,
          "verifiedAt": null,
          "verifiedBy": null
        }
      ],
      "pagination": {
        "page": 1,
        "pageSize": 30,
        "total": 1,
        "totalPage": 1,
        "hasNextPage": false
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L35、L26

### Mock 設定

```ts
// L57
vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    )
// L81
vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ])
// L98
vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }))
// L100
vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    )
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L436
expect(resolve).toHaveBeenCalledWith({
            operation: "NEIGHBORS",
            conceptId: "a",
            cursor: undefined,
        })
// L445
expect(resolve).toHaveBeenCalledWith(
            expect.objectContaining({ operation: "ROOT" }),
        )
// L449
expect(host.querySelector("page-concept-detail")).toBeNull()
// L450
expect(getRelationship).toHaveBeenCalledTimes(1)
// L159
expect(
                host.querySelector("aside header h2")?.textContent?.trim(),
            ).toBe(title)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L431　無法靜態確認 { fixture, host, getRelationship, resolve, waitForTitle } 的值

```ts
renderPage()
```

- L451　無法靜態確認 graph 的值

```ts
fixture.debugElement
        .query(By.directive(TestGraph))
        .injector.get(TestGraph)
```

- L36　無法靜態確認 queryParamMap 的值

```ts
new BehaviorSubject(
        convertToParamMap({ conceptId: "a" }),
    )
```

- L57　無法靜態確認 getRelationship 的值

```ts
vi.fn(
        async ({ conceptId }: { conceptId: string }) => ({
            conceptList: [
                {
                    ...concept,
                    id: conceptId,
                    name: conceptId === "a" ? "Alpha" : "Beta",
                    deletedAt:
                        conceptId === "deleted" ? concept.createdAt : null,
                },
            ],
            archiveList: [{ id: "a", name: "Archive A" }],
            statementList: [],
            relationshipList: [
                {
                    id: "direct",
                    type: "HAS_CONCEPT",
                    source: { entityType: "ARCHIVE", id: "a" },
                    target: { entityType: "CONCEPT", id: conceptId },
                    propertyMap: {},
                },
            ],
        }),
    )
```

- L81　無法靜態確認 getArchive 的值

```ts
vi.fn(async ({ archiveId }: { archiveId: string }) => [
        {
            archive: {
                id: archiveId,
                name: "Archive A",
                type: "WORK",
                status: "ACTIVE",
                description: null,
                publishedDate: null,
                createdAt: concept.createdAt,
                updatedAt: concept.updatedAt,
                deletedAt: null,
            },
            currentFileId: null,
            conceptList: [],
        },
    ])
```

- L98　無法靜態確認 getParents 的值

```ts
vi.fn(async () => ({ parentList: [{ type: "ROOT" }] }))
```

- L100　無法靜態確認 resolve 的值

```ts
vi.fn(
        async ({
            operation,
            cursor,
        }: {
            operation: string;
            cursor?: string;
        }) =>
            operation === "ROOT"
                ? { isolated: group, keyOnly: group }
                : {
                      nodeList: cursor
                          ? [{ id: "b", name: "Beta" }]
                          : [concept],
                      statementList: [],
                      pagination: {
                          hasNextPage: !cursor,
                          nextCursor: cursor ? null : "next",
                      },
                  },
    )
```

- L147　無法靜態確認 graphOverride 的值

```ts
{
        remove: { imports: [ConceptExplorerComponent] },
        add: { imports: [TestGraph] },
    }
```

- L153　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptPageComponent)
```

- L155　無法靜態確認 host 的值

```ts
fixture.nativeElement
```
