# frontend/src/features/search/query/search.query.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 0 / 1 / 0 / 3

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { SearchService } from "#app/shared/api"; // frontend/src/shared/api/index.ts
import { SearchQuery } from "./search.query"; // frontend/src/features/search/query/search.query.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 30f0fa239b2484a1673ff8e82156b490ef15f310e2188bc64ab944bd5b060741 -->

<a id="case-ffb5f066297bb40184239e7ae5349235a61d65559df16d1ca4fc036e70e6ea36"></a>

## uses the trimmed keyword for both the request and the search cache

待分析 · frontend/src/features/search/query/search.query.spec.ts#L8 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

```json
[
  {
    "name": "group",
    "line": 9,
    "value": {
      "resultList": [],
      "returnedCount": 0,
      "truncated": false
    }
  },
  {
    "name": "response",
    "line": 10,
    "value": {
      "archive": {
        "resultList": [],
        "returnedCount": 0,
        "truncated": false
      },
      "concept": {
        "resultList": [],
        "returnedCount": 0,
        "truncated": false
      }
    }
  }
]
```

**測資說明**　待補充

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L11
vi.fn().mockResolvedValue(response)
// L11
vi.fn()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L19
expect(search).toHaveBeenCalledWith({
            keyword: "book",
            targetList: ["ARCHIVE", "CONCEPT"],
            limit: 20,
            includeConceptArchives: true,
        })
// L25
expect(client.getQueryData(["search", "book"])).toEqual(response)
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L11　無法靜態確認 search 的值

```ts
vi.fn().mockResolvedValue(response)
```

- L15　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L16　無法靜態確認 query 的值

```ts
TestBed.inject(SearchQuery)
```
