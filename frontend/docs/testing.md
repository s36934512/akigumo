# 前端測試導讀

遇到回歸時，先從能重現操作的整合測試開始，再沿著失敗的斷言往下找。想看本次新增與修改的檔案、覆蓋率或未解問題，可查閱[本次測試報告](./testing-report.md)。

## 測試計畫與執行方式

| 優先順序 | 先驗證的行為 | 執行層級 |
| --- | --- | --- |
| 1　核心狀態 | 單選與多選、訊息分流、檔案驗證、輸入正規化與 API 錯誤分類 | 純函式、Signal、Service |
| 2　非同步與快取 | 相同查詢共用資料、翻頁順序、過期復原、失效與移除 | 真實 QueryClient、InfiniteQueryObserver、可控制完成順序的 Promise |
| 3　元件操作 | 使用者能否重試、取消、切換面板、編輯關聯、看到正確檔案 | TestBed、真實範本與 DOM 事件 |
| 4　跨模組 | 重新排序後預覽和選取是否跟對 ID、刪除與還原是否更新兩邊畫面 | 同一個 TestBed 中掛載相關元件，共用 QueryClient |

在專案根目錄使用既有 Angular builder。單檔執行也會經過 Angular 編譯，能檢查範本和相依型別。

```sh
npm run test --workspace frontend -- --include='**/archive-browsing.spec.ts'
npm run test --workspace frontend -- --include='**/entities/archive/query/*.spec.ts'
npm run test --workspace frontend
node_modules/.bin/tsc --noEmit -p frontend/tsconfig.app.json
node_modules/.bin/tsc --noEmit -p frontend/tsconfig.spec.json
npm run test:coverage --workspace frontend
```

測試使用 Vitest 和 jsdom。覆蓋率設定在 [angular.json](../angular.json)，可從 `frontend/coverage/frontend/index.html` 查看每個來源檔，或讀取同目錄的 `coverage-summary.json`。只跑部分測試時，報表不能拿來比較全專案的變化。Angular 產生的程式碼和來源位置映射也可能影響數字，判斷風險時要對照實際斷言。

## 先追一次使用者操作

在 [archive-browsing.spec.ts](../src/app/archive-browsing.spec.ts) 找到第一個案例。它把一張集合卡片、CDK 浮層、預覽模型與快取接在一起。以下用 A、B、C 代稱三筆子 Archive。

| 步驟 | 預期看到什麼 | 失敗時先查 |
| --- | --- | --- |
| 掛載列表，尚未停留在卡片上 | 先取根清單與封面 A，尚未取預覽清單 | [ArchivePreviewQuery](../src/entities/archive/query/archive-preview.query.ts) 的父層、檔案類型、頁大小，以及預覽的啟用條件 |
| 滑鼠停留後開啟預覽 | 第一頁是 A、B，下一頁預載 B、C。仍顯示 A | Overlay 開啟事件、預載是否誤改了畫面中的頁窗 |
| 往下、往下、往上、往下 | 依序顯示 B、C、B、C。重疊的 B 只走一次，封面維持 A | [mergeArchiveList](../src/entities/archive/lib/merge-archive-list.ts) 是否依 Archive ID 去重，以及滾輪操作是否序列化 |
| 重新整理後變成 B、C、A，C 同時換檔 | 封面變成 B，預覽仍是 C 並使用新檔案 URL | [預覽模型](../src/entities/archive/ui/archive-item/archive-preview.model.ts) 的 linkedSignal 是否保留同一父層中的選取 ID |
| 移除 C，剩下 A、B | 預覽回到 A，銷毀宿主後浮層消失 | 檔案消失時的回退規則、Overlay 和訂閱清理 |

這組測試只替換 DefaultService 的資料來源，並快轉滑鼠停留計時。回應仍經過 ArchiveApi 與 Zod。測試主動呼叫 `invalidateQueries` 模擬收到更新後的重抓，廣播事件是否真的觸發失效由同步服務的測試另行驗證。

## 對照各組測試

### 路由與統計頁

[路由測試](../src/app/app.routes.spec.ts) 以 `provideRouter(routes)` 掛載完整路由表。每個案例建立自己的測試環境和 QueryClient，單獨執行時不依賴上一個案例的網址或快取。

| 案例 | 模擬情境與保護目的 | 失敗時先查 |
| --- | --- | --- |
| 首頁轉向 | 從 `/` 進入後應落在 `/explorer` 並顯示清單 | 預設 redirect、Shell 的內層 outlet、Explorer 範本 |
| 切換 Archive | 在同一路由將 ID 從 A 換成 B，請求參數和詳情標題都要更新 | 路由參數轉 Signal、詳情查詢鍵及範本的資料來源 |
| 統計查詢時機 | 先經過 Explorer 與詳情頁，確認沒有提前查詢。首次進入統計頁且成功渲染後只查詢一次 | 查詢是否提早掛載、重複建立或主動重新整理 |

[統計頁測試](../src/pages/statistics/ui/statistics-page.component.spec.ts) 直接掛載元件，將「File 總容量」與「Archive 類型分布」分開驗證。先依標題找到區塊，再讀取標籤旁的數值。總數為零時檢查 WORK 的 `0 (0%)`，總數為三時用不同筆數核對 WORK 的 33% 和 SERIES 的 67%。若只有某一列失敗，先看欄位綁定、分母和四捨五入規則。

兩組測試替換 DefaultService，讓請求留在本機。Archive 詳情、列表與統計總覽的回應使用產生的 API 型別檢查，執行時仍走實際的 Zod 解析和 Query。後端契約變動後，須先更新專案的產生檔，TypeScript 才能依新契約檢查測試資料。

### 選取、暫存狀態與操作事件

| 責任與測試 | 模擬情境與保護目的 | 替身及原因 | 失敗時先查 |
| --- | --- | --- | --- |
| [SelectionStore](../src/shared/model/selection-store/selection.store.spec.ts) 管理 ID 集合與衍生狀態 | 空集合 → 單選 → 多選 → 取消。重複 ID 保留第一次加入的順序，批次替換不改動舊快照 | 直接建立 Store，無外部相依 | Set 是否原地修改、`singleSelectedId` 是否仍指向已取消的項目 |
| [清單與選取整合](../src/app/archive-browsing.spec.ts) 讓選取跟著資料移動 | 重排後依 ID 顯示勾選，選取模式擋下雙擊和中鍵，退出後恢復事件 | 測試宿主把 Store 綁到清單輸入，監聽輸出。正式 Explorer 目前沒有啟用這套多選接線 | `track`、`selectedIdSet` 綁定與導航事件的模式判斷 |
| [回收桶](../src/widgets/archive-trash/ui/archive-trash/archive-trash.component.spec.ts) 區分刪除紀錄與 Archive | 勾選兩筆後取消一筆、外部清空、一次只展開一張卡片、子按鈕不冒泡、下一頁失敗保留既有卡片 | 只提供分頁回應與失敗，保留卡片、Store、Query | 是否用錯 deletionId、子按鈕是否重開紀錄、重試是否跳頁 |
| [Overlay](../src/shared/ui/overlay-panel/overlay-panel.directive.spec.ts) 協調唯一開啟的浮層 | 799 ms 離開不開啟，800 ms 才開啟。離開後 200 ms 內移入浮層取消關閉。停用與銷毀時釋放 | 只控制計時，使用真實 XState、CDK Overlay 與 portal | 等待狀態是否被取消、協調服務是否關錯面板、銷毀是否留下監聽器 |

### 查詢與事件同步

| 責任與測試 | 模擬情境與保護目的 | 替身及原因 | 失敗時先查 |
| --- | --- | --- | --- |
| [ArchiveApi](../src/entities/archive/api/archive.api.spec.ts) 分辨可復原錯誤並解析回應 | 只有帶游標的 409 CURSOR_STALE、400 INVALID_CURSOR 才轉成 ArchiveCursorError。首頁失敗應停止。另測批次 ID、空詳情與不完整分頁 | DefaultService 回傳指定資料或 HttpErrorResponse，保留 Zod | 狀態碼與錯誤字串配對、原始 cause、API 契約 |
| [ArchiveCollectionQuery](../src/entities/archive/query/archive-collection.query.spec.ts) 管理列表頁窗 | 等價篩選共用快取，單頁、無限清單、不同父層與 maxPages 分開。NEXT 淘汰首頁，PREVIOUS 失敗仍可從同一游標重試 | 可延後回應的 DefaultService，保留真實 Observer 和游標復原訂閱 | query key、邊界游標、頁序、失效後是否從 null 游標重建 |
| 同檔的快取生命週期案例 | 兩位訂閱者共用預載，最後一位離開才清除。手動更新或移除後重建同名查詢，舊的雙向請求不可繼續拉頁 | 手動完成舊 Promise，刻意讓新舊查詢使用相同游標 | QueryCache 的 removed、observerRemoved、手動更新處理。此處驗證結果被捨棄，不代表網路傳輸已中止 |
| [ArchivePrefetch](../src/entities/archive/query/archive-prefetch.query.spec.ts) 分開管理兩方向與期限 | 兩方向使用相同字串、循環游標、單頁仍新鮮但整條游標鏈剛好到期。到期後仍可明確翻頁 | 固定 Date.now 與回傳頁，排除真實等待 | 方向快取、重複游標終止條件、單頁及整條鏈的期限 |
| [SSE Broker](../src/shared/services/sse-broker.service.spec.ts)、[ArchiveSync](../src/entities/archive/sync/archive.sync.spec.ts)、[ConceptSync](../src/entities/concept/sync/concept.sync.spec.ts) | 共用連線、依網址及事件型別分流、壞訊息後繼續、取消訂閱、重連、SSR。有效事件只標記相關快取 | Broker 測試以 EventTarget 模擬瀏覽器 EventSource。Sync 測試保存回呼，直接送入有效或無效 payload | 連線和 handler 生命週期、UUID 驗證、失效前綴。注意 GRAPH_CHANGED 可能影響多個領域 |

### 清單、預覽與刪除還原

| 責任與測試 | 模擬情境與保護目的 | 替身及原因 | 失敗時先查 |
| --- | --- | --- | --- |
| [Archive Collection](../src/widgets/archive-collection/ui/archive-collection.component.spec.ts) 整合工具列、分頁與手動排序 | 換搜尋條件後舊頁晚到，檢查頁碼、排序與篩選。排序儲存失敗保留草稿，再次送出相同順序。既有案例另測捲動錨點與完整清單一致性 | DefaultService、可控分頁及 jsdom 缺少的幾何量測 | 篩選正規化、舊請求完成時的範圍判斷、排序草稿來源 |
| [Archive Preview 模型](../src/entities/archive/ui/archive-item/archive-preview.model.spec.ts) 維持跨頁位置 | 既有案例跨越第 30、60、90 筆與五頁淘汰邊界，首尾循環。補測無檔首頁、重複游標及舊父層尚有兩次待處理操作時切換父層 | 此層替換 ArchiveApi，方便精確控制每頁和完成順序。保留 TanStack Query 與真實預覽模型 | 無檔過濾、visitedCursorSet、父層 ID、關閉工作階段、待處理操作 |
| [Detail Panel](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.spec.ts) 展示詳情與發起操作 | 重試失敗查詢、只讓直接關聯顯示移除操作、關閉面板、切換 ID 後舊回應晚到。新增 Concept、Pair、刪除都要帶最新目標 | DefaultService 與 DialogService.open，直接核對交給對話框的輸入 | detail key、最新 archiveId、parent、關聯的 type |
| [新增](../src/features/create-archive/ui/create-archive-dialog.component.spec.ts)與[刪除對話框](../src/features/delete-archive/ui/delete-archive-dialog.component.spec.ts) | 新增時限制父層類型、切換類型清空過時選取、進入空目錄再返回。刪除時禁止空批次與重送、失敗留在原處、成功才失效 | DefaultService、DynamicDialogRef、通知服務，方便觀察提交內容及關閉時機 | 表單正規化、scopeStack、canSubmit、mutation 回呼與失效時機 |
| [刪除與還原整合](../src/app/archive-delete-restore.spec.ts) 讓兩個畫面反映同一次變更 | 同時掛載清單、回收桶，預先快取未掛載詳情。刪除後清單變空、回收桶增加紀錄，詳情只標記失效。第一次還原失敗保留面板，第二次成功恢復清單且關閉面板 | 共用一個記錄刪除狀態的 DefaultService 替身，直接掛載刪除對話框，保留真正的兩個 Mutation 與頁面 | 刪除送 archiveIdList，還原送 deletionId。先看請求，再看失效前綴及 restored 事件 |

### Ontology、搜尋與檔案操作

| 責任與測試 | 模擬情境與保護目的 | 替身及原因 | 失敗時先查 |
| --- | --- | --- | --- |
| [ConceptQuery](../src/entities/concept/query/concept.query.spec.ts) 分開清單、根節點與鄰居 | isolated 或 keyOnly 任一類還有資料就繼續查下一頁。拒絕回錯 operation 的有效封包。切換搜尋條件不污染先前結果 | DefaultService 模擬裸資料及含 operation 的封包，保留解析與分頁 | Resolver 回應型別、兩分支的 hasNextPage、query key 與頁碼 |
| [Concept Explorer](../src/widgets/concept-explorer/ui/concept-explorer.component.spec.ts) 同步圖與選取 | 同 ID 的 Archive 與 Concept 仍要分開，忽略錯誤節點。重建圖後恢復選取，銷毀時釋放圖 | jsdom 沒有真實 Canvas，使用 Cytoscape headless 與 preset 排版，仍由 Cytoscape 處理節點及 tap | entityType 與 entityId 組合、同步選取的 effect、DestroyRef |
| [Concept Pair](../src/features/add-archive-concept-pair/ui/add-archive-concept-pair-dialog.component.spec.ts) 組合述詞與多個值 | 兩個子元件共用第一次查詢。拒絕空白名稱、重複值與壞 JSON。加入後清空編輯區，失敗保留草稿，成功只送出資料與回報 workflowId | 替換 DefaultService 與外部對話框參照，保留子元件輸出、Zod、Mutation | 大小寫與空白處理、metadata 的 false 或 0 是否消失、resetKey、草稿對應請求。受理不代表後端圖譜已更新 |
| [Concept 搜尋](../src/entities/concept/lib/concept-search.spec.ts)與[應用程式外殼](../src/app/layouts/app-shell/app-shell.component.spec.ts) | 快速輸入只送最後一個詞，空白清空。Archive 結果進詳情，Concept 帶 queryParams。另測背景點擊和側欄模式切換 | 假時鐘分別控制 250 與 300 ms，監聽 Router.navigate，避免真實換頁 | 去空白與防抖順序、查詢啟用條件、事件冒泡及輸出綁定 |
| [拖放](../src/features/upload-file/ui/upload-drop.directive.spec.ts)與[上傳](../src/features/upload-file/model/upload-file.service.spec.ts) | 巢狀拖入不閃爍，停用時拒收。目錄分批讀至空批次，保留同名檔不同路徑。空清單、零位元組、建立 intent 失敗與重試 | 模擬目錄回呼、DefaultService、Uppy.addFile，避免真的上傳。比對 intent 與排隊的 ID 關係，無須預測 UUID | dragDepth、路徑轉換、驗證位置、intent 成功與元件銷毀的先後順序 |
| [小地圖](../src/features/view-archive-file/ui/archive-minimap/archive-minimap.component.spec.ts)與[容量顯示](../src/pages/statistics/ui/file-size.pipe.spec.ts) | 點擊及拖動換算、忽略其他指標、取消捕捉與更換檢視器。容量測 1024 邊界、極大整數和小數截斷 | 小地圖提供固定 DOM 量測與 Panzoom 接口。容量直接呼叫 Pipe | 位移方向與比例、監聽器解除、BigInt 轉型及單位上限 |

## 新增案例時

- 用 `describe()` 組織同一模組的案例，每個 `it()` 聚焦一個行為。若同一個操作需要核對請求與畫面，讓兩個斷言留在一起，方便分辨錯誤發生在哪一步。
- 優先從元件輸入、輸出、使用者操作和查詢結果觀察行為。單一功能的測試和來源檔並排，跨功能流程放在 `src/app/`。
- 先建立全新的 QueryClient 與資料，再觸發操作，最後分別核對畫面、送出的請求及不應改動的快取。需要檢查第一次錯誤時，關閉自動重試。
- 想重現競態時，保留 Promise 的完成函式，先完成新的請求再放行舊請求。用可觀察條件等待畫面更新，避免靠固定睡眠時間猜測完成時機。
- 時鐘、全域替身、spy 和手動訂閱用完要還原。元件銷毀是待驗證的行為時，在測試內明確銷毀並核對結果。
- 需要檢查真正的 HTTP 方法、路徑或本文時，參考[既有的 Concept Mutation 測試](../src/app/concept-mutation.spec.ts)使用 HttpTestingController，避免連到實際 API。
