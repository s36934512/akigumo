# frontend/src/entities/archive/query/archive-trash.query.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　1 / 1 / 0 / 0 / 7

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { TestBed } from "@angular/core/testing";
import { InfiniteQueryObserver, QueryClient } from "@tanstack/angular-query";
import { vi } from "vitest";
import { ArchiveApi } from "../api/archive.api"; // frontend/src/entities/archive/api/archive.api.ts
import { ArchiveTrashQuery } from "./archive-trash.query"; // frontend/src/entities/archive/query/archive-trash.query.ts
```

### 共用前置與清理

未靜態辨識

<!-- sourceHash 62b6ae02c7e9ec1d875470c7668c5ac5199f92751587ab95b180c2b509724fb7 -->

<a id="case-a17f59aa8d95b84267bf3773fba020eea7f7f1375a5b59f1ebca2d694314baf9"></a>

## keeps trash and child pages in separate caches and preserves the parent filter

已完成 · frontend/src/entities/archive/query/archive-trash.query.spec.ts#L8 列 1

靜態擷取（static）　適用 hooks 未辨識

語意來源　codex · getTrash 與 TestBed.configureTestingModule、filter、fetchNextPage、mock.calls 與兩個 getQueryData 斷言

**測試目的**　確認載入垃圾桶子項的第二頁時，父層篩選條件仍然有效，且根清單快取維持獨立。

**前置條件**　在 Angular TestBed 以 vi.fn 取代 ArchiveApi.getTrash，建立真正的 QueryClient 與 InfiniteQueryObserver。

### 靜態測資與常數初始值

```json
[
  {
    "name": "filter",
    "line": 18,
    "value": {
      "type": "TRASH_CHILDREN",
      "deletionId": "deletion",
      "parentId": "parent",
      "pageSize": 20
    }
  }
]
```

**測資說明**　兩個查詢的 pageSize 都是 20。子項使用 deletionId 為 deletion、parentId 為 parent 的 TRASH_CHILDREN 篩選。Mock 只在第 1 頁回報還有下一頁。

共用 fixture 與 helper　未辨識

### Mock 設定

```ts
// L9
vi.fn(async ({ page }: { page: number }) => ({
        pagination: { page, hasNextPage: page === 1 },
    }))
```

**操作步驟**　先載入 TRASH，再用觀察器重新取得子項並載入下一頁。讀取呼叫參數、分頁狀態與兩個快取，最後清除 client。

**設計上的預期行為**　依序請求根第 1 頁、子第 1 和 2 頁。子項兩次都保留篩選，之後沒有下一頁，根與子快取分別保有一頁和兩頁。

### Assertions 實際驗證的條件

```ts
// L31
expect(getTrash.mock.calls.map(([body]) => body)).toEqual([
            { type: "TRASH", page: 1, pageSize: 20 },
            { ...filter, page: 1 },
            { ...filter, page: 2 },
        ])
// L36
expect(result.hasNextPage).toBe(false)
// L37
expect(client.getQueryData(trash.queryKey)?.pages).toHaveLength(1)
// L38
expect(client.getQueryData(children.queryKey)?.pages).toHaveLength(2)
```

**業務規則**　根層與指定父項的分頁狀態應分開保存。

**Mock 限制與未驗證事項**　只模擬分頁資訊，沒有呼叫後端或檢查實際檔案內容、畫面及錯誤恢復。

### 尚未解析的資訊

- L9　無法靜態確認 getTrash 的值

```ts
vi.fn(async ({ page }: { page: number }) => ({
        pagination: { page, hasNextPage: page === 1 },
    }))
```

- L15　無法靜態確認 client 的值

```ts
new QueryClient()
```

- L16　無法靜態確認 query 的值

```ts
TestBed.inject(ArchiveTrashQuery)
```

- L17　無法靜態確認 trash 的值

```ts
query.infiniteTrash({ type: "TRASH", pageSize: 20 })
```

- L24　無法靜態確認 children 的值

```ts
query.infiniteTrash(filter)
```

- L28　無法靜態確認 observer 的值

```ts
new InfiniteQueryObserver(client, children)
```

- L30　無法靜態確認 result 的值

```ts
await observer.fetchNextPage()
```
