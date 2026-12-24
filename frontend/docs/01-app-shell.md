# 01　啟動與導航

[回導讀索引](README.md) · [啟動](#第一次開啟網站) · [側欄](#一次點擊如何改變側欄) · [返回](#詳情頁的返回按鈕) · [除錯](#維護與除錯) · [自我檢查](#閱讀順序與自我檢查) · [下一章　統計總覽](02-statistics.md)

假設你在「標籤管理」查到一筆 Archive，點進詳情後按「返回」。另開分頁，把同一個詳情網址貼進去，再按「返回」。**為什麼第一次能回到標籤管理，第二次卻回到全部漫畫？**

先把三件事分開。Router 決定網址對應的元件，`AppShellComponent` 決定頁面外圍的介面，`NavigationHistoryService` 記下這次啟動後能辨識的歷史。詳情元件只發出 `back` 事件。讀完本章，你應該能在導航結果出錯時，找出是哪一層做了決定。

> 本章的 `A`、`B`、`42` 是追蹤用的示意 ID。實際操作請使用已有的 Archive 或 Concept。內文描述目前的實作，設計上的推論與尚待驗證的問題會另行標示。

## 第一次開啟網站

### 先分清楚註冊與建立

Angular 的依賴注入（DI）讓程式以型別或 token 取得服務。Provider 說明如何提供依賴。讀到 `providers` 時，還要往下找誰第一次要求實例，才能知道建構式中的訂閱何時開始。

1. [index.html](../src/index.html) 提供 `<base href="/">` 與 `<app-root>`。[main.ts](../src/main.ts) 的 `bootstrapApplication(App, appConfig)` 以 `App` 為根元件，回傳 Promise。最外面的 `catch` 會把啟動失敗寫入 Console。進入頁面後的 Query 失敗要看該頁的錯誤分支。
2. [app.config.ts](../src/app/app.config.ts) 的 `provideRouter(routes)` 提供路由設定，`provideHttpClient()` 提供 HTTP 服務，`provideTanStackQuery(() => new QueryClient())` 提供頁面共用的查詢快取。`provideOptimus` 指定 [AkigumoPreset](../src/app/shared/styles/akigumo.preset.ts)，`provideBrowserGlobalErrorListeners()` 設定瀏覽器全域錯誤監聽。
3. 同一份設定中，`provideAppInitializer` 在應用程式初始化時執行以下程式。它要求一個服務實例，回呼本身沒有回傳要等待的 Promise。

```ts
provideAppInitializer(() => {
    inject(NavigationHistoryService);
}),
```

看 [NavigationHistoryService 的建構式](../src/shared/services/navigation-history.service.ts)。一建立就會訂閱 `router.events`。若把初始化移除，等進入詳情頁才第一次注入服務，先前抵達清單頁的 `NavigationEnd` 就可能已經過去。這可以解釋為何一段沒有使用回傳值的程式會影響「返回」。

### 兩個容易被誤刪的欄位

[app.ts](../src/app/app.ts) 的範本只有 [一個 RouterOutlet](../src/app/app.html)，卻另外注入了 `ArchiveSync`、`ConceptSync`。欄位初始化會觸發服務的建構式。請順著三個檔案讀。

| 位置 | 建立時發生的事 | 銷毀時發生的事 |
| --- | --- | --- |
| [ArchiveSync](../src/entities/archive/sync/archive.sync.ts) | 先註冊 cursor 復原監聽，再註冊 `ARCHIVE_CHANGED`、`ARCHIVE_DELETED`、`GRAPH_CHANGED`，呼叫 `listen()` | 取消 Query Cache 監聽，移除三個處理函式 |
| [ConceptSync](../src/entities/concept/sync/concept.sync.ts) | 註冊 `CONCEPT_DELETED`、`GRAPH_CHANGED`，呼叫相同 URL 的 `listen()` | 移除兩個處理函式 |
| [SseBrokerService](../src/shared/services/sse-broker.service.ts) | `registerHandler(url, type, handler)` 回傳取消註冊函式。`listen(url)` 在瀏覽器檢查 `eventSourcesMap`，已存在就直接返回 | `closeAll()` 關閉連線，清空兩個 Map |

因此兩次 `listen("/api/v1/stream")` 可以共用一條 Server-Sent Events（SSE）連線。`GRAPH_CHANGED` 同時有兩個接收者。若只看事件名稱的數量，會少算一個 handler。

**修改影響**　若刪掉根元件對某個 Sync 的注入，又沒有其他入口建立它，該服務的註冊工作就不會執行。一般的 HTTP 查詢依然可能成功，問題會等到資料改變後才顯現。

### 路由與資料載入是兩個完成時點

以下為首次開啟 `/` 的成功路徑。圖中只畫出相關操作。SSE 建立連線的動作不會等第一則訊息才放行頁面，資料請求與 `NavigationEnd` 的先後也不應當成固定約定。

```mermaid
sequenceDiagram
    participant Boot as main 與 appConfig
    participant Hist as NavigationHistoryService
    participant App as App
    participant Sync as 兩個 Sync 與 Broker
    participant R as Router
    participant Page as Shell 與 Explorer
    Boot->>Hist: initializer 取得實例
    Hist->>R: 訂閱 events
    Boot->>App: 建立根元件
    App->>Sync: 注入服務並註冊事件
    Note over Sync: 同一個 URL 共用 EventSource
    R-->>Hist: NavigationStart
    R->>R: 空路徑重新導向 explorer
    R->>Page: 取得頁面類別並啟用兩層 outlet
    R-->>Hist: NavigationEnd，urlAfterRedirects 為 /explorer
    Hist->>Hist: 記下第一筆，currentIndex 為 0
    Note over Page: 清單元件另有自己的 Query 載入與錯誤狀態
```

### 用兩層 outlet 讀懂路由表

`router-outlet` 是 Angular 安放路由元件的位置。從 [app.routes.ts](../src/app/app.routes.ts) 找兩個 `path: ""`。外層空路徑提供共同的 `AppShellComponent`，不消耗網址片段。子路由的空路徑搭配 `pathMatch: "full"`，只在沒有剩餘路徑時重新導向 `explorer`。目前沒有 `**` 萬用路由，不能假定任何未知網址都會回首頁。

| 進入網址 | [Shell 內層 outlet](../src/app/layouts/app-shell/app-shell.component.html) 的元件 | 這次導航提供什麼 |
| --- | --- | --- |
| `/explorer` | [ExplorerPageComponent](../src/pages/explorer/ui/explorer-page.component.ts) | 根目錄清單，`openedArchiveId` 初值為 `null` |
| `/ontology?conceptId=42` | [ConceptPageComponent](../src/pages/concept/ui/concept-page.component.ts) | `queryParamMap` 中的 `conceptId`，可省略 |
| `/archive/A` | [ArchiveDetailPageComponent](../src/pages/archive-detail/ui/archive-detail-page.component.ts) | `paramMap` 中的 `archiveId`，路徑要求這一段 |
| `/trash` | [ArchiveTrashPageComponent](../src/pages/archive-trash/ui/archive-trash-page.component.ts) | 頁面自己提供 `SelectionStore` |
| `/statistics` | [StatisticsPageComponent](../src/pages/statistics/ui/statistics-page.component.ts) | 頁面建立後觀察統計 Query |

每個子頁的 `loadComponent` 都回傳一個 Promise。例如 `import("#app/pages/explorer")` 透過 [路徑別名](../tsconfig.json) 找到 [pages/explorer/index.ts](../src/pages/explorer/index.ts)，`.then((page) => page.ExplorerPageComponent)` 取出元件類別。這裡取得的是執行頁面所需的程式碼。清單資料要繼續追 [Explorer 範本](../src/pages/explorer/ui/explorer-page.component.html) 裡的 `widget-archive-collection`。

**設計推論**　頁首、側欄和搜尋層放在共同父路由，使它們在一般子頁切換時可以保留狀態。例如切成窄側欄後導向統計頁，父層仍然是同一個 Shell。整頁重新整理會重建它，回到初始設定。若要讓重新整理後也保留選項，需要另找持久化機制。

## 一次點擊如何改變側欄

### 先找唯一可寫入模式的地方

`signal(value)` 建立可寫狀態，`set(next)` 直接指定值，`update(fn)` 根據舊值算下一個值。`computed(fn)` 追蹤計算時讀到的 Signal，依賴改變後，下一次有人讀取時重新計算。`input.required<T>()` 表示子元件必須接到父層提供的值，`output<T>()` 讓子元件發出帶型別的事件。

在 [Shell 範本](../src/app/layouts/app-shell/app-shell.component.html) 把這兩行放在一起讀。

```html
[mode]="sidebarMode()"
(modeChange)="onSidebarModeChange($event)"
```

以上節錄的是同一個元素的兩個屬性。方括號把值傳下去，小括號把事件交回父層。`$event` 在此是下一個模式字串。它來自子元件的 `modeChange.emit(...)`，所以父層可以直接將它設為模式。

| 狀態及擁有者 | 初始值或來源 | 哪個動作會改變它 |
| --- | --- | --- |
| [AppShellComponent](../src/app/layouts/app-shell/app-shell.component.ts) 的 `sidebarMode` | `"pinned"` | `toggleSidebar()` 或 `onSidebarModeChange(mode)` |
| 同一元件的 `sidebarWidth` | 依賴 `sidebarMode()` | 模式改變使計算失效，範本的 `[style.width]` 讀取最新值 |
| 同一元件的 `showSidebarTrigger` | `false` | 隱藏時，左側觸發區的滑鼠進出或焦點進出。兩個切換模式的方法都會清回 `false` |
| 同一元件的 `isSearchOpen` | `false` | `openSearch()` 與 `closeSearch()`。它不參與寬度計算 |
| [NavigationSidebarComponent](../src/app/layouts/app-shell/navigation-sidebar/navigation-sidebar.component.ts) 的 `isExpanded` 和 `isPinned` | 皆由 `mode()` 推導 | 父層傳入新模式後更新，供[按鈕圖示及提示文字](../src/app/layouts/app-shell/navigation-sidebar/navigation-sidebar.component.html)讀取 |

### 三個按鈕各有一套規則

頂欄按鈕從 [AppHeader 範本](../src/widgets/app-header/ui/app-header.component.html) 發出 `sidebarToggle.emit()`，讓 Shell 自己計算下一個模式。側欄的展開鍵與圖釘鍵則各有一份 `Record<NavigationSidebarMode, NavigationSidebarMode>`。`Record<K, V>` 要求表格為每個 `K` 都提供一個 `V`，新增模式時 TypeScript 能提醒你補兩張表。

| 目前模式 | 顯示方式 | 頂欄 `toggleSidebar()` | 側欄 `toggleExpanded()` | 圖釘 `togglePinned()` |
| --- | --- | --- | --- | --- |
| `pinned` | 12rem，佔據版面 | `hidden` | `rail` | `overlay` |
| `rail` | 4rem，只顯示選單圖示 | `pinned` | `pinned` | `hidden` |
| `overlay` | 12rem，絕對定位並顯示遮罩 | `pinned` | `hidden` | `pinned` |
| `hidden` | 寬度 0，`display: none` | `pinned` | 表內為 `overlay`，按鈕不可見 | 表內為 `rail`，按鈕不可見 |

下圖只畫畫面上能操作的轉換。`hidden` 時左側另有一個觸發區。游標移入只讓按鈕可見，按下去才會切換模式。

```mermaid
stateDiagram-v2
    [*] --> pinned
    pinned --> hidden : 頂欄按鈕
    pinned --> rail : 收合
    pinned --> overlay : 圖釘
    rail --> pinned : 展開或頂欄按鈕
    rail --> hidden : 圖釘
    hidden --> overlay : 左側觸發按鈕
    hidden --> pinned : 頂欄按鈕
    overlay --> hidden : 收合或按遮罩
    overlay --> pinned : 圖釘或頂欄按鈕
```

**手動追一次**　由 `pinned` 按圖釘，`togglePinned()` 查表得到 `overlay`。父元件寫回後，寬度仍是 12rem，變動的是 `absolute` 定位和遮罩的 `@if`。如果只監看寬度，就會誤判為點擊無效。這條狀態轉換沒有呼叫 Router 或 API。

### 頂欄搜尋為何能在每頁開啟

[AppHeaderComponent](../src/widgets/app-header/ui/app-header.component.ts) 的 `searchOpen` 只發出通知。Shell 設定 `isSearchOpen` 後由 `@if` 建立 [SearchOverlay](../src/widgets/search-overlay/ui/search-overlay.component.html)。點擊背景會關閉，內容區用 `stopPropagation()` 避免點輸入框時連背景也收到 click。

[SearchPanelComponent.onResultSelect()](../src/features/search/ui/search-panel.component.ts) 先 `close.emit()`，由 Overlay 轉送給 Shell，再依結果種類執行 `router.navigate()`。因此搜尋層關閉不代表導航已成功。關閉會移除面板，下次建立時 `queryText` 從空字串開始。共用 QueryClient 中的搜尋結果有自己的快取生命週期。

## 詳情頁的返回按鈕

### 從使用者動作追到服務

```mermaid
flowchart TD
    E["Explorer 清單"] -->|archiveClick| P["更新 openedArchiveId，顯示側面板"]
    E -->|archiveDoubleClick| R["Router 前往 Archive 詳情頁"]
    C["Concept 引用清單的 RouterLink"] --> R
    U["直接貼入詳情網址"] --> D["ArchiveDetailPageComponent"]
    R --> D
    D --> W["ArchiveDetailComponent 的返回按鈕"]
    W -->|back| B["頁面的 onBack"]
    B --> H{"hasPreviousPage 為真嗎"}
    H -->|是| L["Location.back"]
    H -->|否| F["Router 導向 /explorer"]
```

1. [ExplorerPageComponent.onArchiveDoubleClick(archiveId)](../src/pages/explorer/ui/explorer-page.component.ts) 用 `["/archive", archiveId]` 導航。從 [Concept 引用清單](../src/features/view-concept-archive/ui/view-concept-archive.component.html) 也能透過 `[routerLink]` 走到相同頁面。
2. [詳情頁](../src/pages/archive-detail/ui/archive-detail-page.component.ts) 用 RxJS `map` 取出 `paramMap` 的 `archiveId`，再用 `toSignal` 將連續發出的參數轉成範本可讀的狀態。`requireSync: true` 要求訂閱當下就有值。如果程式拿到的參數表裡沒有這個 ID，`map` 內會拋出 `Missing archiveId route parameter`。單獨輸入 `/archive` 則先遇到路由無法匹配，兩者的除錯起點不同。
3. [詳情 Widget 的返回按鈕](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.html) 發出 `back`。[頁面範本](../src/pages/archive-detail/ui/archive-detail-page.component.html) 的 `(back)="onBack()"` 才把事件交給 `navigationHistory.goBack("/explorer")`。要改直接進站的備援目的地，這是第一個要檢查的呼叫點。

### 歷史如何記住「同一個網址的不同位置」

[NavigationHistoryService](../src/shared/services/navigation-history.service.ts) 只有一個對外操作 `goBack(fallbackRoute: string): void`。它不回傳導航結果，也不直接把索引減一。當 `hasPreviousPage()` 為真，服務要求 `Location.back()`。否則它用 `router.navigateByUrl(fallbackRoute)` 發起一次導航。`void` 表示呼叫端忽略 Promise 的結果，無法藉此判斷何時抵達。

先認識服務裡四個容易混淆的值。

| 值 | 意義 | 為什麼需要它 |
| --- | --- | --- |
| `entryList` | 記憶體中的 `{ id, url }[]`，只記錄本服務辨識到的歷史 | 同一網址可佔不同位置。路由重新導向後用 `urlAfterRedirects` 記下抵達的網址 |
| `currentIndex` | 當前位置的 Signal，初值 0 | `hasPreviousPage` 只看 `currentIndex() > 0`。後退到第一筆時，即使陣列還有三筆，也沒有上一頁 |
| `restoredId` | 建構式內的區域變數，每次 `NavigationStart` 從 `restoredState?.navigationId` 取得 | 瀏覽器恢復舊紀錄時，據此尋找先前的位置。普通導航也會重新賦值，避免沿用上次的 ID |
| `event.id` | 這次成功導航的新 ID | 即使回到舊位置，寫回該格的仍是這次的新 ID |

`router.events` 是持續發出事件的 Observable。`takeUntilDestroyed()` 讓訂閱跟著服務銷毀。程式只處理開始與成功結束，沒有在導航開始的時候先寫入歷史。導航被取消或失敗時，沒有對應的 `NavigationEnd`，因此不會留下那次的成功紀錄。

`recordNavigation(event, restoredId)` 每次收到 `NavigationEnd` 依序判斷以下條件。

1. **是否應該記錄**　從 `lastSuccessfulNavigation()` 取出導航資訊。沒有資訊，或 `extras.skipLocationChange` 為真，就直接返回，連當前格也不覆寫。
2. **瀏覽器在恢復舊位置嗎**　當 `trigger !== "imperative"`，用 `item.id === restoredId && item.url === entry.url` 尋找舊位置。任一條件不符都不算匹配。找不到時清空陣列，把這一頁當作新的第 0 筆。這只重設本地記錄。
3. **程式發起的導航有新增一筆嗎**　若有當前格、沒有 `replaceUrl` 且新舊網址不同，才把索引加一，並以 `entryList.length = index` 截掉原本可前進的部分。第一次導航、替換網址或已成功抵達相同網址，會沿用當前格。
4. **最後寫回**　把這次的 `entry` 放入選定位置，執行 `currentIndex.set(index)`。只有索引的變動會影響 `hasPreviousPage`。若日後要顯示上一頁標題，需另外考慮一般陣列內容改變時如何通知畫面。

### 用具體數字重播兩次返回

假設 `C` 是 `/ontology?conceptId=42`，`A` 是 `/archive/A`，`T` 是 `/trash`。括號中的數字代表這次示意的導航 ID。情境模擬 [重複網址測試](../src/shared/services/navigation-history.service.spec.ts) 的核心分支，最後再加一個從歷史中途換頁的例子。

| 操作完成後 | 這次讀到的 `restoredId` | `entryList` | `currentIndex` | `hasPreviousPage()` |
| --- | --- | --- | --- | --- |
| 首次到 C | 無 | `[C(1)]` | 0 | `false` |
| 由引用清單進入 A | 無 | `[C(1), A(2)]` | 1 | `true` |
| 再導向相同網址 C | 無 | `[C(1), A(2), C(3)]` | 2 | `true` |
| 瀏覽器後退到 A | 2 | `[C(1), A(4), C(3)]` | 1 | `true` |
| 詳情按返回，回到第一個 C | 1 | `[C(5), A(4), C(3)]` | 0 | `false` |
| 瀏覽器前進到 A | 4 | `[C(5), A(6), C(3)]` | 1 | `true` |
| 從 A 點側欄到 T | 無 | `[C(5), A(6), T(7)]` | 2 | `true` |

若只比對網址，兩筆 C 無法區分。若回到 A 時沒有把 2 更新成 4，稍後前進找 4 時會失去匹配，服務便會清空歷史。這是最後寫回 `event.id` 的實際作用。

換成直接貼入 A 的新分頁，初始化後只記得 `[A(1)]`。即使瀏覽器在載入 Akigumo 前已有其他紀錄，本地索引仍是 0，所以按返回會導向 `/explorer`。這也回答了開頭的問題。

**容易漏掉的後果**　備援分支呼叫 `navigateByUrl` 時沒有指定 `replaceUrl`。一般情況會新增一筆 Explorer 紀錄，之後按瀏覽器上一頁仍可能回到 A。另方面，歷史只儲存網址和 ID，無法還原沒寫進網址的側面板、篩選字或捲動位置。

## 維護與除錯

先分辨「操作有沒有送出」、「導航有沒有完成」和「資料有沒有載入」。在開發環境的瀏覽器 Sources 依下表設中斷點，無須修改原始碼。

| 症狀 | 第一個檢查點 | 下一步與修改風險 |
| --- | --- | --- |
| 開啟首頁後沒有內容 | [main.ts](../src/main.ts) 的 `catch`、[路由設定](../src/app/app.routes.ts) 和兩層 outlet | 看 Console 有無啟動或動態 import 錯誤。若元件已在 DOM，檢查 [styles.scss](../src/styles.scss) 的 `router-outlet + *` 高度及父層的 overflow |
| 深層網址從站內能進入，重新整理卻失敗 | Network 的第一筆 Document | 若伺服器先回 404，檢查部署時是否把前端路徑送回入口 HTML。若已收到 HTML，再查 Router 和 JS 載入 |
| 側欄有事件，畫面看似沒變 | `toggleExpanded()` 或 `togglePinned()` → `onSidebarModeChange(mode)` | 檢查 `mode`、`sidebarMode()`、定位樣式與遮罩。修改模式須同步檢查頂欄邏輯、兩份轉換表和隱藏時的恢復入口 |
| 回到錯誤頁面 | `goBack()` 的 `currentIndex()`，再看 `recordNavigation()` 的 `restoredId`、`event.id`、`event.urlAfterRedirects` | 檢查 `trigger`、`replaceUrl`、`skipLocationChange`。快速連按時，第二次呼叫可能仍讀到上次的索引，需記錄兩次 `NavigationEnd` 的實際順序再判定 |
| 詳情頁已出現但資料失敗 | [詳情頁的 archiveId](../src/pages/archive-detail/ui/archive-detail-page.component.ts) → [ArchiveQuery.detail()](../src/entities/archive/query/archive.query.ts) | 核對 Network 內 `/api/v1/archive/id` 的請求內容和回應。路由匹配不保證該 ID 存在 |

**待驗證的介面問題**　[頁首範本](../src/widgets/app-header/ui/app-header.component.html) 的站名有 `routerLink="/explorer"`，但 [AppHeaderComponent](../src/widgets/app-header/ui/app-header.component.ts) 的 `imports` 只有 `Button`。可對照側欄的 `RouterLink` 匯入，檢查實際連結是否具備 `href`、點擊是否產生導航事件。同一個範本顯示 `Ctrl K`，目前能追到的開啟入口是按鈕的 `onClick`。不宜單憑提示文字認定快捷鍵已接通。

### 既有測試能證明什麼

在專案根目錄執行以下指令。

```sh
npm test --workspace frontend -- --include=src/app/app.spec.ts --include=src/app/app.routes.spec.ts --include=src/shared/services/navigation-history.service.spec.ts
```

- [app.spec.ts](../src/app/app.spec.ts) 替換 SSE Broker，檢查事件處理函式的註冊、清理與根 outlet。它沒有打開真實 SSE 連線。
- [app.routes.spec.ts](../src/app/app.routes.spec.ts) 用 `provideRouter(routes)` 載入完整路由表，包含外層 Shell。三個案例分別檢查首頁轉向、Archive ID 切換，以及統計查詢的觸發時機。側欄和搜尋操作另見 [App Shell 測試](../src/app/layouts/app-shell/app-shell.component.spec.ts)。
- [navigation-history.service.spec.ts](../src/shared/services/navigation-history.service.spec.ts) 用測試專用的 `blocked` 和 `**` 路由模擬被攔截及未知的歷史紀錄。測試中的 `?concept=42#selection` 是用來比較完整網址的字串。正式 Concept 頁讀取的參數是 `conceptId`。

## 閱讀順序與自我檢查

**建議順序**　先讀 [main.ts](../src/main.ts) → [app.config.ts](../src/app/app.config.ts) → [app.ts](../src/app/app.ts)。接著把 [路由表](../src/app/app.routes.ts) 和 [Shell 範本](../src/app/layouts/app-shell/app-shell.component.html) 並排。選一個側欄動作追到父元件，再從 [詳情頁 onBack()](../src/pages/archive-detail/ui/archive-detail-page.component.ts) 反查 [歷史服務](../src/shared/services/navigation-history.service.ts) 與它的測試。

1. 為什麼服務在詳情頁仍能注入，移除 initializer 卻可能改變返回結果？
2. 在 `pinned` 按圖釘後，哪個值不變？怎樣確認介面已經切換？
3. `currentIndex` 為 0 但 `entryList.length` 為 3 時，`goBack("/explorer")` 做什麼？
4. `replaceUrl: true` 和 `skipLocationChange: true` 都不會把索引加一。兩者對目前那一格有何差異？
5. 路由測試通過，能證明點擊頁首站名一定能回首頁嗎？

<details>
<summary>展開參考答案與程式位置</summary>

1. [app.config.ts 的 provideAppInitializer](../src/app/app.config.ts) 提早要求實例，[服務建構式](../src/shared/services/navigation-history.service.ts) 才能及時訂閱。若首次建立太晚，就缺少先前的成功導航。
2. [sidebarWidth](../src/app/layouts/app-shell/app-shell.component.ts) 仍為 12rem。[Shell 範本](../src/app/layouts/app-shell/app-shell.component.html) 會改成絕對定位並建立遮罩。
3. [hasPreviousPage 與 goBack()](../src/shared/services/navigation-history.service.ts) 只依目前位置判斷。此時直接導向 `/explorer`，可前進的兩筆不算上一頁。
4. [recordNavigation()](../src/shared/services/navigation-history.service.ts) 在一般程式導航中會以 `replaceUrl` 的新紀錄覆蓋原位置，`skipLocationChange` 則提前返回，保留原紀錄。
5. 不能。[路由測試](../src/app/app.routes.spec.ts) 雖然載入了 Shell，但透過 RouterTestingHarness 直接導航，沒有點擊[頁首站名連結](../src/widgets/app-header/ui/app-header.component.html)。

</details>

### 小型練習

假設產品希望「從窄側欄按頂欄選單鍵時，先完全隱藏，再按一次才回到固定展開」。先寫下你預期要改動的那一條轉換。提示是從 [toggleSidebar()](../src/app/layouts/app-shell/app-shell.component.ts) 開始。

驗收時分別試 `rail → hidden → pinned`、側欄自己的展開鍵 `rail → pinned`，以及在 `hidden` 時從左側觸發區開啟 `overlay`。三組操作都應保留原網址，且完成模式切換後 `showSidebarTrigger()` 應回到 `false`。
