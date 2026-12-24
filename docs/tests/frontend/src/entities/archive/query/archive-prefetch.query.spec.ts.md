# frontend/src/entities/archive/query/archive-prefetch.query.spec.ts

## 檔案概覽

案例／已完成／待分析／過期／未解析項目　2 / 0 / 2 / 0 / 9

以宣告計數。參數表與動態註冊可能在執行時展開。靜態片段僅表示原始碼中出現的操作。

套件　檔案層級

### 匯入與環境依賴

```ts
import { vi } from "vitest";
import {
    ArchivePrefetch,
    archivePrefetchConfig,
} from "./archive-prefetch.query"; // frontend/src/entities/archive/query/archive-prefetch.query.ts
```

### 共用前置與清理

```ts
// L25
afterEach(() => vi.restoreAllMocks())
```

<!-- sourceHash 7143968e71c97322825d397aeab3007b5c933ca15f715d01d5f4f854e7afd8ed -->

<a id="case-9f81875b3fdf1409bdeb4ab30ebdf8f34846d7628675c0c5e8c7f03be03aceeb"></a>

## stops speculative requests at the cursor lifetime while still allowing explicit navigation

待分析 · frontend/src/entities/archive/query/archive-prefetch.query.spec.ts#L27 列 1

靜態擷取（static）　適用 hooks L25

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L8

### Mock 設定

```ts
// L28
vi.spyOn(Date, "now").mockReturnValue(100)
// L28
vi.spyOn(Date, "now")
// L29
vi
        .fn()
        .mockResolvedValueOnce(createPage(null, "old"))
        .mockResolvedValueOnce(createPage(null, "new"))
// L29
vi
        .fn()
        .mockResolvedValueOnce(createPage(null, "old"))
// L29
vi
        .fn()
// L35
now.mockReturnValue(100 + archivePrefetchConfig.cursorLifetimeMs - 1)
// L39
now.mockReturnValue(100 + archivePrefetchConfig.cursorLifetimeMs)
// L25
vi.restoreAllMocks()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L37
expect(request).toHaveBeenCalledExactlyOnceWith("next")
// L43
expect(page.pagination.previousCursor).toBe("new")
// L44
expect(request.mock.calls).toEqual([["next"], ["next"]])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L28　無法靜態確認 now 的值

```ts
vi.spyOn(Date, "now").mockReturnValue(100)
```

- L29　無法靜態確認 request 的值

```ts
vi
        .fn()
        .mockResolvedValueOnce(createPage(null, "old"))
        .mockResolvedValueOnce(createPage(null, "new"))
```

- L33　無法靜態確認 prefetch 的值

```ts
new ArchivePrefetch(request, { forward: 1, backward: 1 })
```

- L41　無法靜態確認 page 的值

```ts
await prefetch.loadPage("next", "forward")
```

<!-- sourceHash 65948a6337f5ee0a411106fd169f0f9dcfae26156de751fde8b9bfe2ad655a9d -->

<a id="case-38824b97970e0b65079310adc70177ef8fca478a9c5d2ebaadcd47bfdd6a1a02"></a>

## deduplicates a looping cursor within each direction while keeping opposite pages independent

待分析 · frontend/src/entities/archive/query/archive-prefetch.query.spec.ts#L47 列 1

靜態擷取（static）　適用 hooks L25

語意來源　待補充

**測試目的**　待補充

**前置條件**　待補充

### 靜態測資與常數初始值

未靜態辨識

**測資說明**　待補充

共用 fixture 與 helper　L8

### Mock 設定

```ts
// L50
vi
        .fn()
        .mockResolvedValueOnce(next)
        .mockResolvedValueOnce(previous)
// L50
vi
        .fn()
        .mockResolvedValueOnce(next)
// L50
vi
        .fn()
// L25
vi.restoreAllMocks()
```

**操作步驟**　待補充

**設計上的預期行為**　待補充

### Assertions 實際驗證的條件

```ts
// L62
expect(pageList).toEqual([next, previous, next])
// L63
expect(request.mock.calls).toEqual([["same"], ["same"]])
```

**業務規則**　待補充

**Mock 限制與未驗證事項**　待補充

### 尚未解析的資訊

- L48　無法靜態確認 next 的值

```ts
createPage("same", "before")
```

- L49　無法靜態確認 previous 的值

```ts
createPage("after", "same")
```

- L50　無法靜態確認 request 的值

```ts
vi
        .fn()
        .mockResolvedValueOnce(next)
        .mockResolvedValueOnce(previous)
```

- L54　無法靜態確認 prefetch 的值

```ts
new ArchivePrefetch(request, { forward: 3, backward: 3 })
```

- L57　無法靜態確認 pageList 的值

```ts
await Promise.all([
        prefetch.loadPage("same", "forward"),
        prefetch.loadPage("same", "backward"),
        prefetch.loadPage("same", "forward"),
    ])
```
