# 03　Explorer 的瀏覽、篩選與清單事件

[回導讀索引](README.md) · [上一章　統計總覽](02-statistics.md) · [工具列](#從工具列追到查詢條件) · [查詢](#從查詢條件追到回應) · [點擊](#從項目事件追到頁面) · [除錯](#維護與除錯) · [自我檢查](#閱讀順序與自我檢查) · [下一章　詳情與子檔案](04-archive-detail.md)

在「全部漫畫」把六欄改成四欄，勾選 `WORK`，再把 Pagination 切成 Infinite。這三個動作都會改畫面。如果在 Network 看到 `/api/v1/archive/query`，該如何判斷是主清單重新查詢、某張卡片要求封面，還是背景預抓？

本章先追一般瀏覽模式，從 `/explorer` 的根清單一路走到畫面上的卡片，再追點擊事件如何回到頁面。先掌握畫面會用哪一組查詢，預抓的佇列、游標復原和捲動定位留給第 05 章。

## 先找狀態的擁有者

[ExplorerPageComponent](../src/pages/explorer/ui/explorer-page.component.ts) 很短。它保存側面板開啟的 `openedArchiveId` 和 `detailPanelMode`，[範本](../src/pages/explorer/ui/explorer-page.component.html) 提供 `{ type: 'ROOT' }`。真正保存工具列選項的是 [ArchiveCollectionComponent](../src/widgets/archive-collection/ui/archive-collection.component.ts)。同一個 Widget 也被[單筆詳情頁](../src/pages/archive-detail/ui/archive-detail-page.component.html)用來顯示子清單。

```mermaid
flowchart TD
    E["ExplorerPageComponent"] -->|ROOT| W["ArchiveCollectionComponent"]
    D["ArchiveDetailPageComponent"] -->|PARENT 與 parentId| W
    T["ArchiveCollectionToolbarComponent"] <-->|model 雙向綁定| W
    W -->|filter 與載入模式| Q["ArchiveCollectionQuery.infiniteCollection"]
    Q -->|查詢設定| O["collectionQuery"]
    O -->|data 的 pages| M["mergeArchiveList"]
    M --> L["archiveList"]
    L -->|一般模式| V["清單範本的迴圈"]
    R["ReorderArchiveComponent 的草稿"] -->|手動排序中| V
    V --> G["ArchiveCardComponent 或 ArchiveListItemComponent"]
    G -->|Archive ID| W
    W -->|Explorer 有綁定點擊事件| E
```

| 狀態 | 初始值和來源 | 改變時影響什麼 |
| --- | --- | --- |
| `scope` | 必填的 `input`。父層指定 `ROOT` 或 `PARENT` | 決定讀哪一層。第二種必須帶 `parentId` |
| `searchQuery`、`archiveTypeList` | 空字串、空陣列 | 改變搜尋文字或類型篩選，也影響能否手動排序 |
| `sortField`、`sortDirection` | `position`、`asc` | 送給伺服器的排序條件。也可選名稱、建立或更新時間 |
| `viewMode`、`columnCount` | `grid`、6 | 控制項目元件與版面。切成 `list` 會隱藏欄數控制，欄數仍由 Widget 保存 |
| `loadMode`、`prefetchPageCount` | `pagination`，預抓輸入預設來自 [archivePrefetchConfig](../src/entities/archive/query/archive-prefetch.query.ts) 的 2 | 決定保留頁數與是否預抓。預設分頁模式傳給查詢的預抓數是 0 |
| `selectionMode`、`selectedIdSet` | 可選輸入，預設 `false` 和空集合 | 前者限制雙擊、中鍵及手動排序。後者只用來判斷項目是否顯示已選取 |
| `isDraggingFiles`、`isDraggingArchive` | 都從 `false` 開始 | 前者控制檔案拖放提示，後者抑制拖曳排序期間的懸停預覽 |

這些 Signal 跟著 Widget 實例存在。關掉 Explorer 側面板只清空 `openedArchiveId`，不會重新建立清單。切換路由使清單銷毀後，新實例會重新套用預設值。若同一實例只收到新的 `scope`，就要看下方的 `effect` 實際重設了什麼。

## 從工具列追到查詢條件

### 讀懂雙向綁定的兩端

[工具列元件](../src/widgets/archive-collection/ui/archive-collection-toolbar/archive-collection-toolbar.component.ts) 宣告 `searchQuery = model.required<string>()`。Angular 的 `model` 讓子元件讀取父層傳入的值，也讓子元件更新它。對照這兩個檔案。

- [清單範本](../src/widgets/archive-collection/ui/archive-collection.component.html) 的 `[(searchQuery)]="searchQuery"` 綁定父元件可寫的 Signal。這裡右邊保留 Signal 本身。
- [工具列範本](../src/widgets/archive-collection/ui/archive-collection-toolbar/archive-collection-toolbar.component.html) 的 `[value]="searchQuery()"` 讀出文字。`(input)="searchQuery.set(searchInput.value)"` 寫入新值，並透過 model 的變更事件同步給父層。

「新增 Archive」是一次性操作，工具列改用 `createArchive.emit()`，由清單的 `onCreateArchive()` 開對話框。「加入既有 Archive」走 `onAttachArchive()`，還會把目前的 `scope` 放入 `data`。讀範本時，先分辨你在追蹤一個持續變動的值，還是一次使用者動作。

### 為什麼要複製陣列再排序

[清單元件的 filter](../src/widgets/archive-collection/ui/archive-collection.component.ts) 把五個來源合成 API 所需的條件。

```ts
protected readonly filter = computed(() => ({
    scope: this.scope(),
    archiveType: [...this.archiveTypeList()].sort(),
    pageSize: 30,
    sort: [{ field: this.sortField(), direction: this.sortDirection() }],
    search: this.searchQuery().trim(),
    include: { currentFile: true },
}));
```

1. 工具列的 `toggleArchiveType(type)` 透過 `filter` 移除選項或展開陣列加入新選項，最後呼叫 `set`。下一次讀取 `filter()` 時會根據最新的 Signal 值運算。
2. JavaScript 的 `sort()` 會原地修改陣列。先複製可以讓篩選條件有穩定的順序，同時保留工具列持有的原始陣列。先選 WORK 再選 SERIES，和先選 SERIES 再選 WORK，最後都是 `["SERIES", "WORK"]`。
3. `sort` 欄位描述伺服器應如何排列 Archive。上一步的 `.sort()` 只整理類型選項，不會依名稱重排收到的資料列。
4. `trim()` 移除搜尋文字兩側的空白。此處沒有防抖（debounce，即等待輸入暫停一段時間才採用新值）。逐字輸入可能依次建立多個查詢條件。

**容易誤判的例子**　從 `"ABC"` 改成 `"ABC "`，原始 Signal 已改變，`filter` 會產生新物件。Angular 追蹤這個物件的參照，TanStack Query 的預設 key 則比較可序列化的內容。此例處理後的搜尋文字相同，可能看到捲動位置重設，卻沒有一份不同的主清單快取。

### 改欄數為何不需要重新查清單

[GridColumnControlComponent.changeColumnCount(delta)](../src/shared/ui/grid-column-control/grid-column-control.component.ts) 接收 `1` 或 `-1`，用上下限把結果限制在 1 至 12。值經過工具列回到清單，再寫入 `[style.--archive-grid-column-count]`。[SCSS](../src/widgets/archive-collection/ui/archive-collection.component.scss) 用 CSS Grid 的 `repeat` 讀取它。

`columnCount` 與 `viewMode` 都沒被 `filter` 或主查詢設定讀取。改欄數不會改變主清單的 key。不過，格狀與列表互換會替換項目元件，新的項目可能再次觀察封面查詢。驗證時要先看請求內容再判斷原因。

## 從查詢條件追到回應

### 分頁按鈕和無限捲動共用 Infinite Query

一般 Query 的結果是一份資料。Infinite Query 把同一組條件下各頁結果放在 `data().pages`，並以 `pageParams` 對應各頁使用的參數。這裡的 cursor 是伺服器提供的字串，交回去即可。介面上看到的頁碼只用於顯示。

[`infiniteCollection(filter, maxPages, prefetchPageCount)`](../src/entities/archive/query/archive-collection.query.ts) 回傳查詢設定。Widget 把設定交給 `injectInfiniteQuery`，結果存為 `collectionQuery`。

| 畫面模式 | 每頁請求筆數 | `maxPages` | 預抓參數 | 一般瀏覽時會顯示什麼 |
| --- | --- | --- | --- | --- |
| `pagination` | 30 | 1 | 0 | 成功換頁後只保留該頁，顯示上一頁與下一頁按鈕 |
| `infinite` | 30 | 5 | 預設 2，前後各自計算 | 合併目前保留的頁面。背景預抓完成不會直接把那些頁加入畫面 |

[archiveInfiniteCollectionQueryKey()](../src/entities/archive/query/archive.key.ts) 回傳 `["archive", "infinite-collection", filter, maxPages]`。從分頁切到無限模式，雖然 `filter` 內容相同，最後一個數字從 1 變 5，兩組查詢就可區分。預抓深度與單次 cursor 都沒有加入這個 key。

此處覆寫了 `gcTime: 0` 與 `retry: false`。一個不再被觀察且閒置的查詢可很快被回收，不能套用統計頁預設的五分鐘。一般失敗也沒有自動重試。特定 cursor 錯誤另有 [resetQueries 復原流程](../src/entities/archive/sync/archive-cursor-recovery.ts)，觀察到重新讀取首頁時要區分原因。

### 在 Network 認出主清單

假設是在根目錄，先勾選 WORK 再勾選 SERIES，輸入 `"  海  "`，並以名稱降冪排列。以最後這組條件的第一頁為例，[ArchiveApi.query(filter, cursor)](../src/entities/archive/api/archive.api.ts) 組合的 `POST /api/v1/archive/query` 本文如下。

```json
{
    "query": {
        "scope": { "type": "ROOT" },
        "archiveType": ["SERIES", "WORK"],
        "pageSize": 30,
        "sort": [{ "field": "name", "direction": "desc" }],
        "search": "海",
        "include": { "currentFile": true },
        "type": "LIST_ARCHIVE",
        "cursor": null
    }
}
```

`ArchiveCollectionFilter` 以 TypeScript 的 `Omit` 從[產生的請求型別](../src/shared/api/model/postApiV1ArchiveQueryBodyQuery.ts) 移除 `type` 和 `cursor`。這表示組合畫面條件時不用自行管理操作名稱和換頁位置。`queryFn` 提供 `pageParam`，API 再加入 `LIST_ARCHIVE` 識別值。

同一個端點也用於[封面與懸停預覽](../src/entities/archive/query/archive-preview.query.ts)。封面指定 `PARENT`、`FILE_CONTAINER`、`pageSize: 1`。預覽清單則要求 30 筆。若首頁中有很多非檔案容器的項目，即使主清單處於單頁模式，也可能出現多筆封面請求。只看 URL 會把這些不同用途混在一起。

### 回應少了一層 data，項目又少了哪些欄位

1. [API](../src/entities/archive/api/archive.api.ts) 先以 [PostApiV1ArchiveQuery200](../src/shared/api/generated-zod/model/default/postApiV1ArchiveQuery200.zod.ts) 驗證整個回應，再回傳 `.data`。所以每一頁用 `page.archiveList` 和 `page.pagination` 取值。瀏覽器看到的外層 `type` 和 `data` 不會再包一層進 `pages`。
2. [`mergeArchiveList(pageList)`](../src/entities/archive/lib/merge-archive-list.ts) 預設接收空陣列，輸出合併後的項目陣列。`T extends { archive: { id: string } }` 只要求每筆有 ID，其他欄位仍保留原本的型別。Map 依 ID 寫入。若兩頁依序是 `[A, B舊]`、`[B新, C]`，結果為 `[A, B新, C]`。B 的位置取第一次插入的順序，值取後一次寫入。
3. [清單範本](../src/widgets/archive-collection/ui/archive-collection.component.html) 用 `track item.archive.id` 讓 Angular 辨識重複渲染時的同一筆項目。傳入卡片前另組 `{ archive: item.archive, currentFileId: item.currentFileId ?? null }`。因此 `placement` 即使存在於伺服器回應，也沒有傳進卡片。
4. 手動排序啟用後，迴圈的資料來源會換成 `reorder.archiveList()`。若你正在除錯拖曳後的順序，只看 `collectionQuery.data()` 會漏掉尚未儲存的排列。

## 何時重設頁碼與捲動

`linkedSignal` 適合需要保留手動更新、又會隨來源重設的值。清單的 `page` 來源是目前第一個保留頁面的 `pagination.hasPreviousPage`。當來源顯示沒有上一頁或資料尚未到達時，計算回傳 1。有上一頁時則保留 `previous?.value`，缺值才回到 1。

以共 61 筆、每頁 30 筆為例，`totalPage` 從回應計算 `Math.ceil(61 / 30) = 3`。在分頁按鈕模式下，依序做下列操作。

| 操作 | 請求與狀態 | 預期畫面 |
| --- | --- | --- |
| 初次成功 | `cursor: null`，`hasPreviousPage: false` | 第 1 / 3 頁 |
| 點下一頁 | `loadNextPage()` 交給 `loadCollectionPage(false)`，以第一頁的 `nextCursor` 取資料 | 成功後才 `page.set(2)`，捲到開頭 |
| 再按下一頁但一般請求失敗 | `result.isSuccess` 不成立 | 若舊頁仍在，保留第 2 頁，頁碼不先加一 |
| 改成新關鍵字，首批只剩 8 筆且無上一頁 | `filter` 改變，從新查詢取得 `total: 8` | 第 1 / 1 頁 |

[建構式的 effect](../src/widgets/archive-collection/ui/archive-collection.component.ts) 讀取 `filter()`、`loadMode()` 和 `viewport()`。前兩個呼叫即使沒有把回傳值存起來，仍會建立相依。作用是清掉 `pendingDirection`、`activeDirection`，並在有 DOM 元素時把 `scrollTop` 設為 0。頁碼由 `linkedSignal` 和翻頁結果管理，搜尋文字及欄數不在這個重設清單中。

**競態追蹤**　假設你在查「海」的第二頁，請求尚未完成就改查「山」。兩個篩選條件有不同的 key。`loadCollectionPage` 還會保留發送時的 `filter` 參照與 `mode`。等待完成後先比對它們，若已改變就返回，避免把「海」的頁碼或捲動位置寫回「山」。這層檢查保護 UI，不保證傳輸已中止。

`isLoading` 把 `collectionQuery.isFetching()` 和 `reorder()?.preparing()` 合併。`viewChild` 取得的子元件在初次建立時可能還不可用，所以採用 `?.`。`loadCollectionPage` 還要檢查頁面是否存在、是否已有進行中的方向，以及是否取得 viewport。若連按兩次卻只送出一次請求，可先檢查這些條件。

## 從項目事件追到頁面

[ArchiveCardComponent](../src/entities/archive/ui/archive-card/archive-card.component.ts) 和 [ArchiveListItemComponent](../src/entities/archive/ui/archive-list-item/archive-list-item.component.ts) 都繼承 [ArchiveItemView](../src/entities/archive/ui/archive-item/archive-item-view.ts)。這是一個抽象 Directive，將共用輸入、輸出和主元素的事件綁定提供給兩種元件。若列表的 TypeScript 很短，先看它的父類別。

| 原始事件 | 共用行為 | [清單 Widget](../src/widgets/archive-collection/ui/archive-collection.component.ts) 接手後 | [Explorer](../src/pages/explorer/ui/explorer-page.component.html) 的結果 |
| --- | --- | --- | --- |
| `click` | 發出 `archiveClick`，值為 Archive ID | 範本直接轉發 | `openedArchiveId.set(id)`，建立或更新詳情面板 |
| `dblclick` | 發出 `archiveDoubleClick` | `selectionMode()` 為真就返回 | 一般模式交給 `onArchiveDoubleClick(id)` 換頁 |
| `auxclick` | `onAuxClick()` 只接受 `button === 1` | 選取模式會擋下中鍵 | 目前頁面沒有綁定 `archiveMiddleClick`，無法由此推定會開新分頁 |

**待驗證的互動差異**　一般瀏覽器雙擊過程可以先發生單擊。這裡沒有延遲單擊等待雙擊判斷。若快速開詳情前看到側面板或單筆請求，請同時在 `archiveClick` 和 `archiveDoubleClick` 的接收處中斷，觀察實際事件順序。共用元件的測試分開派發兩種事件，無法代替真實雙擊的時序。

## 維護與除錯

| 症狀 | 先追的檔案和變數 | 判讀方式 |
| --- | --- | --- |
| 已輸入文字卻看不到新結果 | [工具列](../src/widgets/archive-collection/ui/archive-collection-toolbar/archive-collection-toolbar.component.html) 的 `searchInput.value` → [Widget](../src/widgets/archive-collection/ui/archive-collection.component.ts) 的 `searchQuery()` → `filter().search` | 比對去掉空白後的值與 Network 本文。此處不經全域搜尋的 `SearchQuery` |
| 清單顯示空白或載入失敗 | [範本](../src/widgets/archive-collection/ui/archive-collection.component.html) 的 `isPending()`、`isError() && isEmpty()`、`isEmpty()` | 載入中時 `archiveList()` 也可能是空陣列，先看分支順序。失敗且無項目才顯示整頁錯誤和 `refetch()` |
| 某一頁失敗仍有內容 | 同一範本的 `isFetchNextPageError()` 和 `isFetchPreviousPageError()` | 無限模式有個別重試入口。一般分頁在已有內容時沒有同樣的錯誤提示。捲動自動觸發在 `isError()` 時也會停止 |
| 同一筆重複或內容顯得過舊 | [mergeArchiveList](../src/entities/archive/lib/merge-archive-list.ts) 與 `track item.archive.id` | 在合併前逐頁列出 ID、名稱和次序。若改成單純 `flatMap`，跨頁重複 ID 會進入同一個迴圈 |
| 手動排序按鈕反灰 | [ReorderArchiveComponent.canStart](../src/features/reorder-archive/ui/reorder-archive.component.ts) | 除了載入或儲存，搜尋、類型篩選、選取模式和非 `position asc` 排序都會影響入口 |

對照現有的 [清單 Widget 測試](../src/widgets/archive-collection/ui/archive-collection.component.spec.ts)、[合併測試](../src/entities/archive/lib/merge-archive-list.spec.ts) 和 [項目事件測試](../src/entities/archive/ui/archive-item/archive-item-view.spec.ts)。在根目錄可執行以下指令。

```sh
npm test --workspace frontend -- --include=src/widgets/archive-collection/ui/archive-collection.component.spec.ts --include=src/entities/archive/lib/merge-archive-list.spec.ts --include=src/entities/archive/ui/archive-item/archive-item-view.spec.ts
```

測試的 `renderCollection()` 用 `PARENT` 和每頁 1 筆的模擬回應讓兩頁資料容易驗證。讀到「第 2 / 2 頁」時，請分清楚測試回應的 `pageSize` 和元件要求的 30。捲動測試也模擬了元素高度，實際格線與視窗尺寸仍需在瀏覽器核對。

## 閱讀順序與自我檢查

**建議順序**　[Explorer 範本](../src/pages/explorer/ui/explorer-page.component.html) → [工具列](../src/widgets/archive-collection/ui/archive-collection-toolbar/archive-collection-toolbar.component.ts) → [清單元件](../src/widgets/archive-collection/ui/archive-collection.component.ts) → [Query 設定](../src/entities/archive/query/archive-collection.query.ts) → [API](../src/entities/archive/api/archive.api.ts) → [合併](../src/entities/archive/lib/merge-archive-list.ts) → [清單範本](../src/widgets/archive-collection/ui/archive-collection.component.html) → [項目事件](../src/entities/archive/ui/archive-item/archive-item-view.ts)。

1. 把六欄改成四欄、切成列表、切成無限捲動，哪個操作會改變主清單的 key？
2. 為什麼類型陣列要先複製再排序？會改變伺服器回傳項目的顯示順序嗎？
3. 兩頁包含同一個 ID、不同名稱時，哪個名稱會出現？位置由誰決定？
4. 翻頁後立刻換關鍵字，哪兩個機制避免舊結果接管新畫面？
5. 如果要讓中鍵開啟新分頁，需要先確認哪一層的事件綁定？

<details>
<summary>展開參考答案與程式位置</summary>

1. 無限捲動會把 `maxPages` 從 1 改成 5。欄數和展示方式都不在 [filter 與查詢設定](../src/widgets/archive-collection/ui/archive-collection.component.ts) 或 [key](../src/entities/archive/query/archive.key.ts) 中。
2. [filter](../src/widgets/archive-collection/ui/archive-collection.component.ts) 避免原地修改 Signal 保存的陣列，同時統一選項順序。回傳項目的順序由送出的 `sort` 條件及伺服器結果決定。
3. [mergeArchiveList](../src/entities/archive/lib/merge-archive-list.ts) 以 Map 保留第一次插入位置，後一次的資料值取代前值。
4. [查詢 key](../src/entities/archive/query/archive.key.ts) 依篩選條件隔離結果，[loadCollectionPage()](../src/widgets/archive-collection/ui/archive-collection.component.ts) 等待後再次檢查 `filter` 和 `mode`，防止舊操作更新 UI。
5. [ArchiveItemView](../src/entities/archive/ui/archive-item/archive-item-view.ts) 已能送出 ID，清單一般模式也有轉送。先檢查真正決定導航的 [Explorer 範本](../src/pages/explorer/ui/explorer-page.component.html)。

</details>

### 小型練習

在工具列設計「清除篩選」按鈕，只清除搜尋文字和類型，不改目前範圍、排序、欄數、展示或載入模式。先找出哪兩個 `model` 可用，再預測這次點擊會引發哪些 `computed` 和 `effect`。驗收時比較根目錄和子清單的請求本文，確認 `scope` 沒變，且新條件的第一頁會回到頂端。
