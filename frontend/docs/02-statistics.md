# 02　統計總覽，從 HTTP 回應到畫面上的 1.5 KB

[回導讀索引](README.md) · [上一章　啟動與導航](01-app-shell.md) · [請求流程](#追蹤一次請求) · [快取](#離開再回來會發生什麼) · [除錯](#維護與除錯) · [自我檢查](#閱讀順序與自我檢查) · [下一章　瀏覽與篩選](03-explorer.md)

從側欄點「統計」，你會看到 Archive、File、Concept 三張摘要卡和三種分布。試著先預測兩件事。這六個區塊會發出幾種統計請求？Network 回傳 HTTP 200 後，畫面還可能顯示「無法載入統計資料」嗎？

這一頁適合第一次讀 TanStack Query。它只觀察一個固定的查詢，沒有表單、分頁與寫入。可以先學會分辨**查詢設定、查詢結果、伺服器回應、顯示格式**，再把相同的追蹤方法用在 Explorer。

## 追蹤一次請求

### 兩個 overview 的差異

先對照 [StatisticsPageComponent](../src/pages/statistics/ui/statistics-page.component.ts) 和 [StatisticsQuery](../src/entities/statistics/query/statistics.query.ts)。

```ts
// StatisticsPageComponent
readonly overview = injectQuery(() => this.statisticsQuery.overview());
```

```ts
// StatisticsQuery
public overview() {
    return queryOptions({
        queryKey: statisticsOverviewQueryKey,
        queryFn: () => this.statisticsApi.getOverview(),
    });
}
```

`StatisticsQuery.overview()` 不接收參數，回傳一份設定。`queryKey` 是快取中辨識這份資料的鍵。`queryFn` 是稍後需要抓取資料時才執行的函式。在元件中斷點暫停時，於 Console 執行 `this.statisticsQuery.overview()` 就可查看設定。

元件的 `overview` 則是 `injectQuery` 建立的查詢結果介面。它會觀察 QueryClient 中對應的查詢，讓範本透過 `overview.data()`、`overview.isError()` 等 Signal 讀取最新結果。這裡的「觀察」指資料變動時會收到通知，讀取一次 `data()` 並不會重新送出一次 GET。

**為什麼要傳函式**　外層 `() => this.statisticsQuery.overview()` 供 Angular Query 追蹤查詢設定讀取的 Signal。本頁沒有把可變篩選條件讀進去，所以切換側欄不會換一個 key。內層 `() => this.statisticsApi.getOverview()` 把發送請求的時機留給 Query。若在組裝設定時就先呼叫 API，便可能在決定是否需要取資料前發出請求。

### 從網址找到真正執行 HTTP 的位置

```mermaid
sequenceDiagram
    actor U as 使用者
    participant Page as StatisticsPageComponent
    participant Q as QueryObserver 與 QueryClient
    participant API as StatisticsApi
    participant HTTP as DefaultService 與 angularHttp
    participant Server as API 伺服器
    U->>Page: 開啟 /statistics
    Page->>Q: 觀察 statistics 與 overview 組成的 key
    alt 已有成功資料
        Q-->>Page: 可先讀取快取
    else 首次載入
        Q-->>Page: pending
    end
    opt 需要抓取資料
        Q->>API: 執行 queryFn
        API->>HTTP: getApiV1StatisticsOverview()
        HTTP->>Server: GET /api/v1/statistics/overview
        Server-->>HTTP: HTTP 回應
        HTTP-->>API: Promise 完成或拒絕
        alt JSON 與 Schema 相符
            API-->>Q: parse 後的資料
            Q-->>Page: 更新快取與結果 Signal
        else HTTP 或解析失敗
            API-->>Q: 拋出錯誤
            Q-->>Page: 重試用盡後進入 error
        end
    end
```

| 閱讀位置 | 輸入、輸出與責任 | 修改時的關聯 |
| --- | --- | --- |
| [app.routes.ts](../src/app/app.routes.ts) | `statistics` 路由載入元件，元件建立查詢 | 側欄只負責導航。若進入其他頁就出現統計請求，先查還有誰觀察相同的 key |
| [statistics.query.ts](../src/entities/statistics/query/statistics.query.ts) | `statisticsQueryKey` 是 `["statistics"]`，展開並加上 `"overview"` 形成 `["statistics", "overview"]` | `as const` 讓 TypeScript 保留唯讀 tuple 的字面值型別。未來若加入影響結果的條件，請讓 key 與請求一起反映它 |
| [StatisticsApi.getOverview()](../src/entities/statistics/api/statistics.api.ts) | 無參數。等待用戶端回傳，執行 `GetApiV1StatisticsOverview200.parse(response)`，回傳解析結果的 Promise | 它沒有捕捉錯誤或改回空資料。網路錯誤和 Schema 不合都能傳到 Query |
| [DefaultService.getApiV1StatisticsOverview()](../src/shared/api/default/default.service.ts) | 指定 GET、URL 與回傳型別，將設定和注入的 HttpClient 傳給 `angularHttp` | 此檔由 [Orval](../orval.config.ts) 產生。若規格改變，要回查輸入規格與生成結果，手動修改可能在下次生成時被覆蓋 |
| [angularHttp<T>(config, http)](../src/shared/api/angular-http.ts) | 呼叫 `http.request`，預設回應格式為 JSON。RxJS `firstValueFrom` 訂閱 Observable，把第一筆結果或錯誤交給 Promise | 這是多個端點共用的轉接函式。`as Promise<T>` 只影響型別，執行時的欄位驗證在上一層 API Service |

## 資料在哪裡變成畫面

### 同一份回應提供六個區塊

[範本](../src/pages/statistics/ui/statistics-page.component.html) 透過 `@else if (overview.data(); as data)` 為成功資料取區塊內的別名。三張卡片與下方的迴圈都讀這個物件。前端沒有抓取所有 Archive 再逐筆計算總數。

| 畫面 | 欄位 | 轉換或邊界 |
| --- | --- | --- |
| Archive 卡片和兩種分布 | `archive.total`、`deleted`、`byType`、`byStatus` | 類型用 `item.type` 追蹤列，狀態用 `item.status`。只有類型列計算百分比 |
| File 卡片和 MIME Type 分布 | `file.total`、`deleted`、`totalSize`、`byMimeType` | 總容量和各列 `size` 都走 `fileSize`。`mimeType` 為 `null` 時顯示「未知類型」 |
| Concept 卡片 | `concept.total`、`deleted`、`verified`、`unverified` | 顯示後端回傳的四個數量，不用總數減掉已驗證數來猜未驗證數 |

三個分布各有 `@empty`。成功收到空陣列只會讓對應分布顯示「沒有資料」。若欄位整個缺少，[Zod Schema](../src/shared/api/generated-zod/model/default/getApiV1StatisticsOverview200.zod.ts) 就可能先拒絕整份回應。

**判讀限制**　該 Schema 要求計數為非負整數，並限制 Archive 類型與狀態的列舉值。它沒有要求各列加總一定等於 `total`。單靠此處無法推斷已刪除項目是否計入每一種統計。

### 為什麼三個類型的百分比可能只加到 99

[`getPercentage(count, total)`](../src/pages/statistics/ui/statistics-page.component.ts) 先判斷分母，`total === 0` 直接回傳 0，避免 `0 / 0` 得到 `NaN`。其他情況用 `Math.round((count / total) * 100)`。若三種類型各 1 筆，總數 3，三次獨立四捨五入各為 33。

範本的 `@let percentage` 讓文字和 `[style.width.%]` 共用同一個值。這是範本內的局部變數，沒有額外存入快取。若要調整精度，先決定文字與長條要不要一起改。現有函式也沒有把結果限制在 100 以內，看到 120% 應先核對分子和分母。

### 容量的三種失敗位置

[FileSizePipe.transform(value: string)](../src/pages/statistics/ui/file-size.pipe.ts) 把輸入交給 `BigInt`。`BigInt` 可精確表示大整數，整數除法會捨棄小數。程式以 1024 倍遞增 `divisor`，直到下一個單位太大或已到 PB。單位為 B 時直接輸出整數，其他單位分兩次計算。

以 `"1536"` 為例，`divisor` 最後為 `1024n`，整數部分為 `1536n / 1024n = 1n`。餘數 `512n` 乘 10 再除以 `1024n` 得 `5n`，所以輸出 `1.5 KB`。`2047` bytes 會顯示 `1.9 KB`，因為只保留第一位小數，沒有四捨五入。顯示單位沿用程式中的 KB、MB 等字樣。

| `file.totalSize` 的原始 JSON 值 | Zod 解析 | Pipe 或畫面結果 |
| --- | --- | --- |
| `"1023"` | 成功 | `1023 B` |
| `"1024"` | 成功 | `1.0 KB` |
| `"1536"` | 成功 | `1.5 KB` |
| `1536` | 失敗，預期是字串 | 進入查詢錯誤處理，沒有走到這筆資料的 Pipe |
| `"1.5 KB"` | 成功，Schema 只要求是字串 | `BigInt("1.5 KB")` 會拋錯。此時查詢本身可以已成功，應檢查範本求值時的例外 |

以上假設其他欄位都合法。若想允許新的容量格式，先確認它是資料契約變更或只是畫面顯示需求，因為兩者應改的層次不同。

## 離開再回來會發生什麼

### 看懂資料狀態和傳輸狀態

`status` 描述結果，`fetchStatus` 描述傳輸。`isPending()` 對應 `status === "pending"`，`isFetching()` 對應 `fetchStatus === "fetching"`。有資料仍可同時抓取更新，首次等待也可能因離線暫停。

[統計範本](../src/pages/statistics/ui/statistics-page.component.html) 依序檢查 `isPending()`、`isError()`、`data()`，並沒有用 `isFetching()` 取代整頁。假設從空快取開始，依序觀察下列情境。

| 時點 | `status` / `fetchStatus` | `data()` | 目前範本顯示 |
| --- | --- | --- | --- |
| 首次送出 | `pending / fetching` | 尚無 | 載入統計資料中 |
| 首次成功 | `success / idle` | 版本 A | 版本 A |
| 重新進入，舊資料還在且正在更新 | `success / fetching` | 版本 A | 版本 A，沒有獨立的更新指示 |
| 更新成功 | `success / idle` | 版本 B | 版本 B |
| 下一次背景更新最終失敗 | `error / idle` | 可仍保留版本 B | 「無法載入統計資料」，因為錯誤分支排在資料分支前 |

這也解釋了為何「網路面板正在載入」和「卡片已經有數字」可以同時成立。反過來，錯誤畫面也不一定代表快取已經空了。

### 把「過期」和「回收」放在同一條時間線

[app.config.ts](../src/app/app.config.ts) 建立 `new QueryClient()`，統計 Query 沒有覆寫 `staleTime`、`gcTime` 或 `retry`。以下是此工作區安裝的 `@tanstack/query-core` 5.108.7 在瀏覽器的一般預設，可在安裝後的 `node_modules/@tanstack/query-core/src/` 對照 `query.ts` 的 `isStaleByTime`、`queryObserver.ts` 的 `shouldFetchOnMount`、`removable.ts` 和 `retryer.ts`。其他 Query 可以自行覆寫這些設定。

1. **0 秒**　首次完成。預設 `staleTime` 為 0，資料立刻可被視為過期。它仍可顯示，程式也沒有設定週期輪詢。單純經過一秒不會因此一直發送 GET。
2. **10 秒**　離開統計頁。若沒有其他觀察者且查詢閒置，預設約 5 分鐘後回收。`gcTime` 計算的是無人觀察的時間。
3. **30 秒**　返回統計頁。還能取到舊值，掛載時可背景重新請求。分頁重新可見、重新連線也可能觸發過期查詢更新。
4. **另一種走法**　若從第 10 秒開始離開超過 5 分鐘，且該筆已被回收，下一次進入就會再經歷無資料的等待畫面。整頁重新整理也會建立新的 QueryClient。

**重複請求與競態**　相同 key 的一般首次讀取若已在進行，Query 可以共用尚未完成的 Promise。`getOverview()` 沒有接收或轉送 `AbortSignal`，快速切走後，已送出的請求仍可能完成並留下快取。若連續看到多次 GET，先比對觸發時間與回應。瀏覽器預設失敗後最多重試 3 次，連續失敗可能看見首次加 3 次重試。關閉重試的測試不會重現這段等待。

**為什麼新增 Archive 後統計沒有立即更新**　[ArchiveSync](../src/entities/archive/sync/archive.sync.ts) 和 [ConceptSync](../src/entities/concept/sync/concept.sync.ts) 都沒有對 `["statistics"]` 呼叫 `invalidateQueries`。停留在此頁收到 `GRAPH_CHANGED` 並不會經由這兩個 handler 重抓統計。若要新增同步，需先確認哪些事件會影響哪些數字，並評估短時間多個事件產生的請求量。

## 維護與除錯

| 症狀 | 先看哪裡 | 如何縮小問題 |
| --- | --- | --- |
| 首次進頁找不到 GET | [頁面](../src/pages/statistics/ui/statistics-page.component.ts) 的 `overview` 和 [Query](../src/entities/statistics/query/statistics.query.ts) 的 `queryFn` | 確認元件已建立。分別在 `overview()`、`getOverview()` 設中斷點，辨認建立設定和真正執行請求 |
| GET 失敗 | [DefaultService](../src/shared/api/default/default.service.ts) 的路徑和 [開發代理](../proxy.conf.json) | 看 Network 的狀態碼、回應本文及 Content-Type。若收到 HTML，先查路徑與代理 |
| HTTP 200 仍出錯 | [StatisticsApi](../src/entities/statistics/api/statistics.api.ts) 的 `.parse(response)` | 看 `overview.error()`。若為 ZodError，讀 `issues` 的 `path`，例如 `["file", "totalSize"]`。新增的列舉值也可能令解析失敗 |
| Query 成功但渲染報錯 | [FileSizePipe](../src/pages/statistics/ui/file-size.pipe.ts) 的 `BigInt(value)` | 分別核對 `file.totalSize` 和 `file.byMimeType[i].size`。同一個 Pipe 服務兩種位置 |
| 舊值在更新失敗後消失 | [範本](../src/pages/statistics/ui/statistics-page.component.html) 的分支順序 | 同時觀察 `overview.data()`、`overview.isRefetchError()`、`overview.isFetching()`。保留舊值時也應讓讀者知道更新失敗 |

### 用現有測試定位行為

在專案根目錄一起執行[路由測試](../src/app/app.routes.spec.ts)和[統計頁測試](../src/pages/statistics/ui/statistics-page.component.spec.ts)。

```sh
npm test --workspace frontend -- --include=src/app/app.routes.spec.ts --include=src/pages/statistics/ui/statistics-page.component.spec.ts
```

路由測試在 Explorer 與 Archive 詳情頁確認 `getOverview` 尚未被呼叫，首次進入統計頁且資料顯示後確認只呼叫一次。

統計頁測試先找區塊標題，再比對指定標籤旁的值。File 的「總容量」應為 `1.5 KB`。Archive 類型分布在總數為零時，WORK 應顯示 `0 (0%)`。另用 3 筆 Archive 確認 WORK 和 SERIES 各自顯示 `1 (33%)` 與 `2 (67%)`，防止類型和比例錯置。

測試以產生的 `GetApiV1StatisticsOverview200` 約束統計回應，替換 DefaultService 的網路存取，保留 Schema 驗證、範本計算與 Pipe。這些案例未驗證真實 HTTP 傳輸、錯誤重試與背景更新失敗。

## 閱讀順序與自我檢查

**建議順序**　先從 [統計範本](../src/pages/statistics/ui/statistics-page.component.html) 的 `file.totalSize` 往回追 [頁面](../src/pages/statistics/ui/statistics-page.component.ts) → [Query](../src/entities/statistics/query/statistics.query.ts) → [API](../src/entities/statistics/api/statistics.api.ts) → [共用 HTTP 轉接](../src/shared/api/angular-http.ts)，再拿測試的 `"1536"` 依序走過 [Schema](../src/shared/api/generated-zod/model/default/getApiV1StatisticsOverview200.zod.ts) 和 [Pipe](../src/pages/statistics/ui/file-size.pipe.ts)。

1. 在頁面多加一個顯示 `overview.data()?.file.total` 的區塊，為什麼不會因此多一次 GET？
2. 如果 `archive.byType` 是空陣列，與缺少 `byType` 欄位有什麼差別？
3. `"2047"` 為什麼顯示 `1.9 KB`？若收到 `"1.9 KB"`，在哪裡出錯？
4. 有舊資料時背景更新失敗，為何只看到錯誤？重新進入為何可能又發出請求？

<details>
<summary>展開參考答案與程式位置</summary>

1. [元件的 overview](../src/pages/statistics/ui/statistics-page.component.ts) 已建立查詢。[範本](../src/pages/statistics/ui/statistics-page.component.html) 讀同一份結果 Signal。真正取資料的是 [queryFn](../src/entities/statistics/query/statistics.query.ts)。
2. [Schema](../src/shared/api/generated-zod/model/default/getApiV1StatisticsOverview200.zod.ts) 接受空陣列，[範本](../src/pages/statistics/ui/statistics-page.component.html) 會顯示該區的 `@empty`。缺少必要欄位則會在 [getOverview()](../src/entities/statistics/api/statistics.api.ts) 解析時失敗。
3. [FileSizePipe.transform()](../src/pages/statistics/ui/file-size.pipe.ts) 用 BigInt 除法截斷小數。已帶單位的字串可通過字串 Schema，但 `BigInt(value)` 無法解析。
4. [範本](../src/pages/statistics/ui/statistics-page.component.html) 的錯誤分支優先。[統計 Query](../src/entities/statistics/query/statistics.query.ts) 沿用 [QueryClient](../src/app/app.config.ts) 的預設值，重新掛載時可能重抓過期資料。

</details>

### 小型練習

設計一個「更新中」提示。首次進入時保留原本的載入畫面，已有資料且背景抓取時保留卡片並顯示提示。若背景更新失敗，改為在舊資料上方顯示警告，首次失敗仍顯示整頁錯誤。

先把前述狀態表的五列各畫出預期結果，再思考範本該先判斷 `data()`、`isPending()` 還是 `isError()`。驗收時確認只是讀取現有結果，沒有新增第二個 Query 或手動發送請求。
