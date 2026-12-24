# frontend/src/features/edit-concept-statement/ui/concept-statement-dialog/concept-statement-dialog.component.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　7 / 0 / 7 / 0 / 72

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { DynamicDialogRef } from "@openng/optimus-ui/dynamicdialog";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import type { ConceptStatement } from "../../model/concept-statement"; // frontend/src/features/edit-concept-statement/model/concept-statement.ts
import { ConceptStatementDialogComponent } from "./concept-statement-dialog.component"; // frontend/src/features/edit-concept-statement/ui/concept-statement-dialog/concept-statement-dialog.component.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 842a40880b13e86848d91586800a9e5eca988740224928321e34fe63717652b6 -->

<a id="case-95ba62592efef0f990917180301abbae66aa4b255b7bae294445b77d2fd4ed35"></a>

## searches and writes only the selected IDs in %s direction

待分析 · frontend/src/features/edit-concept-statement/ui/concept-statement-dialog/concept-statement-dialog.component.spec.ts#L122 列 1 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 122,
    "value": [
      "SUBJECT",
      "VALUE"
    ]
  },
  {
    "name": "workflowId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000009"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L18、L9、L15

### Mock 設定

```ts
// L24
vi.fn().mockResolvedValue({ workflowId })
// L24
vi.fn()
// L25
vi.fn()
// L26
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L137
expect(save().disabled).toBe(true)
// L150
expect(search).toHaveBeenCalledWith(
                    expect.objectContaining({
                        search: item.name,
                        showDeleted: false,
                    }),
                )
// L156
expect(host.querySelectorAll("select")).toHaveLength(
                    incoming ? 2 : 1,
                )
// L160
expect(
                        host.querySelector('input[type="checkbox"]'),
                    ).not.toBeNull()
// L167
expect(host.textContent).toContain(
            incoming ? "日本 → 位於 → 東京" : "東京 → 位於 → 日本",
        )
// L170
expect(await accept()).toEqual([
            {
                targetId: incoming ? country.id : place.id,
                pairList: [
                    {
                        statement: { id: key.id },
                        value: [{ id: incoming ? place.id : country.id }],
                    },
                ],
            },
        ])
// L72
expect(selectList().length).toBeGreaterThanOrEqual(2)
// L74
expect(
                    host.querySelector('input[type="checkbox"]'),
                ).not.toBeNull()
// L103
expect(close).toHaveBeenCalledWith({ workflowId })
// L105
expect(submit).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L134　無法靜態確認 {             fixture,             host,             select,             search,             reverse,             accept,             save,             pickValue,         } 的值

```ts
await renderDialog()
```

- L135　無法靜態確認 incoming 的值

```ts
role === "VALUE"
```

- L138　無法靜態確認 inputList 的值

```ts
host.querySelectorAll<HTMLInputElement>(
            'input[type="search"]',
        )
```

- L141　無法靜態確認 keyIndex 的值

```ts
incoming ? 1 : 0
```

- L24　無法靜態確認 submit 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L25　無法靜態確認 close 的值

```ts
vi.fn()
```

- L26　無法靜態確認 search 的值

```ts
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

- L60　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptStatementDialogComponent)
```

- L65　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L79　無法靜態確認 control 的值

```ts
selectList()[index]
```

- L91　無法靜態確認 checkbox 的值

```ts
host.querySelector<HTMLInputElement>(
            `input[type="checkbox"][value="${id}"]`,
        )
```

- L9　無法靜態確認 [place, key, country, region] 的值

```ts
["東京", "位於", "日本", "關東"].map(
    (name, index) => ({
        id: `00000000-0000-4000-8000-00000000000${index}`,
        name,
    }),
)
```

<!-- sourceHash ae8d89255bf4c64f15dbf35a1979ef197a2853eee141c5dd1a1209b937b1f674 -->

<a id="case-ce0c25468ca853ef88817b5621ef0371d16c096ada0b605c70fbc40156c6e1ca"></a>

## prefills the KEY and submits a direction and KEY change in one request

待分析 · frontend/src/features/edit-concept-statement/ui/concept-statement-dialog/concept-statement-dialog.component.spec.ts#L184 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "workflowId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000009"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L18、L16、L9、L15

### Mock 設定

```ts
// L24
vi.fn().mockResolvedValue({ workflowId })
// L24
vi.fn()
// L25
vi.fn()
// L26
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L187
expect(selectList()[0].value).toBe(key.id)
// L190
expect(await accept()).toEqual([
        {
            targetId: place.id,
            retireStatementId: original.id,
            removeValueIdList: [country.id],
            pairList: [],
        },
        {
            targetId: country.id,
            pairList: [
                { statement: { id: region.id }, value: [{ id: place.id }] },
            ],
        },
    ])
// L72
expect(selectList().length).toBeGreaterThanOrEqual(2)
// L74
expect(
                    host.querySelector('input[type="checkbox"]'),
                ).not.toBeNull()
// L103
expect(close).toHaveBeenCalledWith({ workflowId })
// L105
expect(submit).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L186　無法靜態確認 { reverse, select, accept, selectList } 的值

```ts
await renderDialog(original)
```

- L24　無法靜態確認 submit 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L25　無法靜態確認 close 的值

```ts
vi.fn()
```

- L26　無法靜態確認 search 的值

```ts
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

- L60　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptStatementDialogComponent)
```

- L65　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L79　無法靜態確認 control 的值

```ts
selectList()[index]
```

- L91　無法靜態確認 checkbox 的值

```ts
host.querySelector<HTMLInputElement>(
            `input[type="checkbox"][value="${id}"]`,
        )
```

- L16　無法靜態確認 original 的值

```ts
{ id: "21-0-0", subject: place, key, valueList: [country] }
```

- L9　無法靜態確認 [place, key, country, region] 的值

```ts
["東京", "位於", "日本", "關東"].map(
    (name, index) => ({
        id: `00000000-0000-4000-8000-00000000000${index}`,
        name,
    }),
)
```

<!-- sourceHash 4587c7e17d0c907168b307a99bc9af894f58c61910bf64a5c602744503f63243 -->

<a id="case-447075117d2c63fec8dc6bc5de850e541b522e0eee636a18495241accd4497e5"></a>

## submits a multi-selection in one pair and retains picks across searches

待分析 · frontend/src/features/edit-concept-statement/ui/concept-statement-dialog/concept-statement-dialog.component.spec.ts#L206 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "workflowId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000009"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L18、L9、L15

### Mock 設定

```ts
// L24
vi.fn().mockResolvedValue({ workflowId })
// L24
vi.fn()
// L25
vi.fn()
// L26
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L217
expect(host.querySelectorAll('input[type="checkbox"]')).toHaveLength(1)
// L220
expect(host.textContent).toContain("東京 → 位於 → 日本、關東")
// L221
expect(await accept()).toEqual([
        {
            targetId: place.id,
            pairList: [
                {
                    statement: { id: key.id },
                    value: [{ id: country.id }, { id: region.id }],
                },
            ],
        },
    ])
// L72
expect(selectList().length).toBeGreaterThanOrEqual(2)
// L74
expect(
                    host.querySelector('input[type="checkbox"]'),
                ).not.toBeNull()
// L103
expect(close).toHaveBeenCalledWith({ workflowId })
// L105
expect(submit).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L207　無法靜態確認 { select, pickValue, host, fixture, accept } 的值

```ts
await renderDialog()
```

- L210　無法靜態確認 input 的值

```ts
host.querySelectorAll<HTMLInputElement>(
        'input[type="search"]',
    )[1]
```

- L24　無法靜態確認 submit 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L25　無法靜態確認 close 的值

```ts
vi.fn()
```

- L26　無法靜態確認 search 的值

```ts
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

- L60　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptStatementDialogComponent)
```

- L65　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L79　無法靜態確認 control 的值

```ts
selectList()[index]
```

- L91　無法靜態確認 checkbox 的值

```ts
host.querySelector<HTMLInputElement>(
            `input[type="checkbox"][value="${id}"]`,
        )
```

- L9　無法靜態確認 [place, key, country, region] 的值

```ts
["東京", "位於", "日本", "關東"].map(
    (name, index) => ({
        id: `00000000-0000-4000-8000-00000000000${index}`,
        name,
    }),
)
```

<!-- sourceHash 25fdd0e12973fbeaf9c9ab8995d323bc8602314c713733d11fff0fd2425b10ec -->

<a id="case-88735875caf90b67420e01341499f578fe3890fbfd6d6680c7e0bd3aa71804a3"></a>

## appends only new values under the original subject and KEY from a VALUE detail

待分析 · frontend/src/features/edit-concept-statement/ui/concept-statement-dialog/concept-statement-dialog.component.spec.ts#L234 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "workflowId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000009"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L18、L9、L16、L15

### Mock 設定

```ts
// L24
vi.fn().mockResolvedValue({ workflowId })
// L24
vi.fn()
// L25
vi.fn()
// L26
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L241
expect(selectList()).toHaveLength(0)
// L242
expect(host.querySelector(`input[value="${country.id}"]`)).toBeNull()
// L243
expect(host.querySelector(`input[value="${place.id}"]`)).toBeNull()
// L245
expect(await accept()).toEqual([
        {
            targetId: place.id,
            pairList: [
                { statement: { id: key.id }, value: [{ id: region.id }] },
            ],
        },
    ])
// L72
expect(selectList().length).toBeGreaterThanOrEqual(2)
// L74
expect(
                    host.querySelector('input[type="checkbox"]'),
                ).not.toBeNull()
// L103
expect(close).toHaveBeenCalledWith({ workflowId })
// L105
expect(submit).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L235　無法靜態確認 { selectList, host, pickValue, accept } 的值

```ts
await renderDialog(
        undefined,
        false,
        country,
        original,
    )
```

- L24　無法靜態確認 submit 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L25　無法靜態確認 close 的值

```ts
vi.fn()
```

- L26　無法靜態確認 search 的值

```ts
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

- L60　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptStatementDialogComponent)
```

- L65　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L79　無法靜態確認 control 的值

```ts
selectList()[index]
```

- L91　無法靜態確認 checkbox 的值

```ts
host.querySelector<HTMLInputElement>(
            `input[type="checkbox"][value="${id}"]`,
        )
```

- L9　無法靜態確認 [place, key, country, region] 的值

```ts
["東京", "位於", "日本", "關東"].map(
    (name, index) => ({
        id: `00000000-0000-4000-8000-00000000000${index}`,
        name,
    }),
)
```

- L16　無法靜態確認 original 的值

```ts
{ id: "21-0-0", subject: place, key, valueList: [country] }
```

<!-- sourceHash c349b8805cb92ded51a551d973d48cdbf7d0c5d0daf63777a02bfb4e6a4ac743 -->

<a id="case-b9ae542bdf9082f8676312f43410b90ac250e358adc39365c09735cc609d4d9b"></a>

## changes only the selected value from KEY detail

待分析 · frontend/src/features/edit-concept-statement/ui/concept-statement-dialog/concept-statement-dialog.component.spec.ts#L255 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "workflowId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000009"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L18、L16、L9、L15

### Mock 設定

```ts
// L24
vi.fn().mockResolvedValue({ workflowId })
// L24
vi.fn()
// L25
vi.fn()
// L26
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L258
expect(await accept()).toEqual([
        {
            targetId: place.id,
            retireStatementId: original.id,
            removeValueIdList: [country.id],
            pairList: [
                {
                    statement: { id: key.id },
                    value: [{ id: region.id }],
                },
            ],
        },
    ])
// L72
expect(selectList().length).toBeGreaterThanOrEqual(2)
// L74
expect(
                    host.querySelector('input[type="checkbox"]'),
                ).not.toBeNull()
// L103
expect(close).toHaveBeenCalledWith({ workflowId })
// L105
expect(submit).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L256　無法靜態確認 { select, accept } 的值

```ts
await renderDialog(original, false, key)
```

- L24　無法靜態確認 submit 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L25　無法靜態確認 close 的值

```ts
vi.fn()
```

- L26　無法靜態確認 search 的值

```ts
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

- L60　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptStatementDialogComponent)
```

- L65　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L79　無法靜態確認 control 的值

```ts
selectList()[index]
```

- L91　無法靜態確認 checkbox 的值

```ts
host.querySelector<HTMLInputElement>(
            `input[type="checkbox"][value="${id}"]`,
        )
```

- L16　無法靜態確認 original 的值

```ts
{ id: "21-0-0", subject: place, key, valueList: [country] }
```

- L9　無法靜態確認 [place, key, country, region] 的值

```ts
["東京", "位於", "日本", "關東"].map(
    (name, index) => ({
        id: `00000000-0000-4000-8000-00000000000${index}`,
        name,
    }),
)
```

<!-- sourceHash 3f6ae12528eab352596b2b763f1d024545c13a5023c7f843607a8f5247f3614e -->

<a id="case-9485c2e954bedd93abb9f32a8b91afa8a0ff6ebab3a722ac3a7258e01b504117"></a>

## removes the exact version from VALUE without submitting a replacement

待分析 · frontend/src/features/edit-concept-statement/ui/concept-statement-dialog/concept-statement-dialog.component.spec.ts#L273 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "workflowId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000009"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L18、L16、L9、L15

### Mock 設定

```ts
// L24
vi.fn().mockResolvedValue({ workflowId })
// L24
vi.fn()
// L25
vi.fn()
// L26
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L279
expect(host.textContent).toContain("東京 → 位於 → 日本")
// L280
expect(search).not.toHaveBeenCalled()
// L281
expect(await accept()).toEqual([
        {
            targetId: place.id,
            retireStatementId: original.id,
            removeValueIdList: [country.id],
            pairList: [],
        },
    ])
// L72
expect(selectList().length).toBeGreaterThanOrEqual(2)
// L74
expect(
                    host.querySelector('input[type="checkbox"]'),
                ).not.toBeNull()
// L103
expect(close).toHaveBeenCalledWith({ workflowId })
// L105
expect(submit).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L274　無法靜態確認 { host, search, accept } 的值

```ts
await renderDialog(
        original,
        true,
        country,
    )
```

- L24　無法靜態確認 submit 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L25　無法靜態確認 close 的值

```ts
vi.fn()
```

- L26　無法靜態確認 search 的值

```ts
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

- L60　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptStatementDialogComponent)
```

- L65　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L79　無法靜態確認 control 的值

```ts
selectList()[index]
```

- L91　無法靜態確認 checkbox 的值

```ts
host.querySelector<HTMLInputElement>(
            `input[type="checkbox"][value="${id}"]`,
        )
```

- L16　無法靜態確認 original 的值

```ts
{ id: "21-0-0", subject: place, key, valueList: [country] }
```

- L9　無法靜態確認 [place, key, country, region] 的值

```ts
["東京", "位於", "日本", "關東"].map(
    (name, index) => ({
        id: `00000000-0000-4000-8000-00000000000${index}`,
        name,
    }),
)
```

<!-- sourceHash b53234735978009c611e0f9b199b5ea4c00026b99fc24b1b83c7473aef4936fc -->

<a id="case-3f56dc15c82116c87d9d3e4073d35d10d9224cf47948fc9949bef9ba95fc71be"></a>

## submits selected values for removal without rewriting retained values

待分析 · frontend/src/features/edit-concept-statement/ui/concept-statement-dialog/concept-statement-dialog.component.spec.ts#L291 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "workflowId",
    "line": 15,
    "value": "00000000-0000-4000-8000-000000000009"
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L18、L16、L9、L15

### Mock 設定

```ts
// L24
vi.fn().mockResolvedValue({ workflowId })
// L24
vi.fn()
// L25
vi.fn()
// L26
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L296
expect(host.textContent).toContain("東京 → 位於 → 日本、關東")
// L297
expect(await accept()).toEqual([
        {
            targetId: place.id,
            retireStatementId: original.id,
            removeValueIdList: [country.id, region.id],
            pairList: [],
        },
    ])
// L72
expect(selectList().length).toBeGreaterThanOrEqual(2)
// L74
expect(
                    host.querySelector('input[type="checkbox"]'),
                ).not.toBeNull()
// L103
expect(close).toHaveBeenCalledWith({ workflowId })
// L105
expect(submit).toHaveBeenCalledOnce()
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L292　無法靜態確認 { host, accept } 的值

```ts
await renderDialog(
        { ...original, valueList: [country, region] },
        true,
    )
```

- L24　無法靜態確認 submit 的值

```ts
vi.fn().mockResolvedValue({ workflowId })
```

- L25　無法靜態確認 close 的值

```ts
vi.fn()
```

- L26　無法靜態確認 search 的值

```ts
vi.fn(async ({ search }: { search: string }) => ({
        conceptList: [place, key, country, region]
            .filter((item) => item.name.includes(search))
            .map((item) => ({
                ...item,
                description: null,
                createdAt: "2026-01-01T00:00:00Z",
                updatedAt: "2026-01-01T00:00:00Z",
                deletedAt: null,
                verifiedBy: null,
                verifiedAt: null,
                version: 1,
            })),
        pagination: {
            page: 1,
            pageSize: 30,
            total: 4,
            totalPage: 1,
            hasNextPage: false,
        },
    }))
```

- L60　無法靜態確認 fixture 的值

```ts
TestBed.createComponent(ConceptStatementDialogComponent)
```

- L65　無法靜態確認 host 的值

```ts
fixture.nativeElement
```

- L79　無法靜態確認 control 的值

```ts
selectList()[index]
```

- L91　無法靜態確認 checkbox 的值

```ts
host.querySelector<HTMLInputElement>(
            `input[type="checkbox"][value="${id}"]`,
        )
```

- L16　無法靜態確認 original 的值

```ts
{ id: "21-0-0", subject: place, key, valueList: [country] }
```

- L9　無法靜態確認 [place, key, country, region] 的值

```ts
["東京", "位於", "日本", "關東"].map(
    (name, index) => ({
        id: `00000000-0000-4000-8000-00000000000${index}`,
        name,
    }),
)
```
