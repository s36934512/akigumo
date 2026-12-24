# frontend/src/entities/archive/api/archive.api.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　4 / 0 / 4 / 0 / 19

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　ArchiveApi

### 匯入與環境依賴

```ts
import { HttpErrorResponse } from "@angular/common/http";
import { TestBed } from "@angular/core/testing";
import { vi } from "vitest";
import { ZodError } from "zod";
import { DefaultService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { ArchiveApi, ArchiveCursorError } from "./archive.api"; // frontend/src/entities/archive/api/archive.api.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 0b24ae9bcf23e0ad62fd61b2de4919ec2358f30010157cd135da74a5ee48da0a -->

<a id="case-5bb8e005aa075b53ae915a4f310e78df0a3700804a0dc6f08f4d30226ecba665"></a>

## ArchiveApi › classifies %i only on a cursor request and preserves the HTTP cause

待分析 · frontend/src/entities/archive/api/archive.api.spec.ts#L31 列 5 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 31,
    "value": [
      [
        409,
        "CURSOR_STALE"
      ],
      [
        400,
        "INVALID_CURSOR"
      ]
    ]
  },
  {
    "name": "filter",
    "line": 29,
    "value": {
      "scope": {
        "type": "ROOT"
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L9、L29

### Mock 設定

```ts
// L39
request.mockRejectedValue(failure)
// L10
vi.fn()
// L11
vi.fn()
// L12
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L41
expect(api.query(filter)).rejects.toBe(failure)
// L43
expect(nextPage).rejects.toBeInstanceOf(ArchiveCursorError)
// L44
expect(nextPage).rejects.toMatchObject({
                cause: failure,
                message: error,
            })
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L37　無法靜態確認 { api, request } 的值

```ts
createArchiveApi()
```

- L38　無法靜態確認 failure 的值

```ts
new HttpErrorResponse({ status, error })
```

- L42　無法靜態確認 nextPage 的值

```ts
api.query(filter, "next")
```

- L10　無法靜態確認 request 的值

```ts
vi.fn()
```

- L11　無法靜態確認 batch 的值

```ts
vi.fn()
```

- L12　無法靜態確認 detail 的值

```ts
vi.fn()
```

<!-- sourceHash 231889449812c108e6be61db2e7dda5ad15414c4514e85528b28e6d762f90d9e -->

<a id="case-2f8ad5e8a58d0a22d5a4bcc77ebee13ad7e89fc87f0a27c7303ff745eb24b735"></a>

## ArchiveApi › passes through unrelated %i errors (%s) without resetting the window

待分析 · frontend/src/entities/archive/api/archive.api.spec.ts#L51 列 5 · each

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "參數表",
    "line": 51,
    "value": [
      [
        409,
        "CONFLICT"
      ],
      [
        500,
        "CURSOR_STALE"
      ],
      [
        400,
        "CURSOR_STALE"
      ]
    ]
  },
  {
    "name": "filter",
    "line": 29,
    "value": {
      "scope": {
        "type": "ROOT"
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L9、L29

### Mock 設定

```ts
// L60
request.mockRejectedValue(failure)
// L10
vi.fn()
// L11
vi.fn()
// L12
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L61
expect(api.query(filter, "next")).rejects.toBe(failure)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L58　無法靜態確認 { api, request } 的值

```ts
createArchiveApi()
```

- L59　無法靜態確認 failure 的值

```ts
new HttpErrorResponse({ status, error })
```

- L10　無法靜態確認 request 的值

```ts
vi.fn()
```

- L11　無法靜態確認 batch 的值

```ts
vi.fn()
```

- L12　無法靜態確認 detail 的值

```ts
vi.fn()
```

<!-- sourceHash aa4a3b6fd6abe49f4023e7946cf53a639e1f7a0336c19c38ce67843e8f902f2a -->

<a id="case-f1a37dfddd756409006fc536dcf601068301307877aeb5582b76aa86f14b4059"></a>

## ArchiveApi › rejects missing detail and broken page data before they reach the cache

待分析 · frontend/src/entities/archive/api/archive.api.spec.ts#L65 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "filter",
    "line": 29,
    "value": {
      "scope": {
        "type": "ROOT"
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　L9、L29

### Mock 設定

```ts
// L67
detail.mockResolvedValue([])
// L68
request.mockResolvedValue({
            type: "LIST_ARCHIVE",
            data: { archiveList: [] },
        })
// L10
vi.fn()
// L11
vi.fn()
// L12
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L72
expect(api.getById("missing")).rejects.toBeInstanceOf(ZodError)
// L73
expect(api.query(filter)).rejects.toBeInstanceOf(ZodError)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L66　無法靜態確認 { api, detail, request } 的值

```ts
createArchiveApi()
```

- L10　無法靜態確認 request 的值

```ts
vi.fn()
```

- L11　無法靜態確認 batch 的值

```ts
vi.fn()
```

- L12　無法靜態確認 detail 的值

```ts
vi.fn()
```

<!-- sourceHash 42fab4c7215651d4c0696eafc4733dd1597cd932204b4615106e97b45eba1351 -->

<a id="case-b9fa36b1ec8a9d743ed38038366cfd14436080cf1c6334fa1a813d60586a54b2"></a>

## ArchiveApi › maps batch ids in order and validates the whole response

待分析 · frontend/src/entities/archive/api/archive.api.spec.ts#L76 列 5

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L9

### Mock 設定

```ts
// L78
batch
            .mockResolvedValueOnce([])
            .mockResolvedValueOnce([{ archive: null }])
// L78
batch
            .mockResolvedValueOnce([])
// L10
vi.fn()
// L11
vi.fn()
// L12
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L81
expect(api.getByIdBatch(["b", "a"])).resolves.toEqual([])
// L82
expect(batch).toHaveBeenCalledWith([
            { archiveId: "b" },
            { archiveId: "a" },
        ])
// L86
expect(api.getByIdBatch(["a"])).rejects.toBeInstanceOf(ZodError)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L77　無法靜態確認 { api, batch } 的值

```ts
createArchiveApi()
```

- L10　無法靜態確認 request 的值

```ts
vi.fn()
```

- L11　無法靜態確認 batch 的值

```ts
vi.fn()
```

- L12　無法靜態確認 detail 的值

```ts
vi.fn()
```
