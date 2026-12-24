# Akigumo 前端程式導讀

第一次閱讀，建議先了解頁面怎麼載入，再用統計頁追一次簡單查詢，最後從 Explorer 的清單點進單筆 Archive。若正在排查特定問題，可以[依症狀選讀](#建議閱讀順序)。

[01 啟動與導航](01-app-shell.md) → [02 統計總覽](02-statistics.md) → [03 瀏覽與篩選](03-explorer.md) → [04 詳情與子檔案](04-archive-detail.md)

修改功能前，可用[前端測試導讀](testing.md)找到對應的測試情境、替身與失敗排查方式。[測試報告](testing-report.md)列出本次檔案、覆蓋率與待驗證風險。

- [從畫面找到入口](#從畫面找到入口)
- [從目錄看模組依賴](#從目錄看模組依賴)
- [追蹤資料與畫面更新](#追蹤資料與畫面更新)
- [功能清單與撰寫順序](#功能清單與撰寫順序)
- [建議閱讀順序](#建議閱讀順序)
- [維護時先核對的邊界](#維護時先核對的邊界)

**範圍與證據**　本頁依目前工作區的 `frontend/src/`、範本、設定與測試整理。連結指向現有檔案。目錄中的章名、難度與順序是導讀建議。程式能確認的行為與待驗證的風險分開列出，後端處理結果及事件到達順序不能只靠前端推定。

## 從畫面找到入口

[main.ts](../src/main.ts) 的 `bootstrapApplication(App, appConfig)` 是起點。[app.config.ts](../src/app/app.config.ts) 註冊 Router、HttpClient、QueryClient 和 Optimus 主題，並在初始化時建立 `NavigationHistoryService`。[App](../src/app/app.ts) 注入 `ArchiveSync` 和 `ConceptSync`，讓事件訂閱能在切換頁面時持續運作。

先對照 [app.routes.ts](../src/app/app.routes.ts) 和兩層 `router-outlet`。[外層](../src/app/app.html) 顯示 `AppShellComponent`，其[內層](../src/app/layouts/app-shell/app-shell.component.html) 才是以下五個由 `loadComponent` 載入的頁面。`/` 會重新導向 `/explorer`。

| 網址與使用情境 | 頁面入口 | 先找哪個狀態或事件 |
| --- | --- | --- |
| `/explorer` 瀏覽根目錄 | [ExplorerPageComponent 範本](../src/pages/explorer/ui/explorer-page.component.html) | `scope.type = ROOT`。單擊由 `archiveClick` 設定 `openedArchiveId`，雙擊由 [onArchiveDoubleClick()](../src/pages/explorer/ui/explorer-page.component.ts) 導航。 |
| `/archive/:archiveId` 閱讀單筆 Archive | [ArchiveDetailPageComponent](../src/pages/archive-detail/ui/archive-detail-page.component.ts) | `paramMap` 轉成 `archiveId` Signal。[範本](../src/pages/archive-detail/ui/archive-detail-page.component.html) 同時將 ID 交給詳情元件及 `PARENT` 範圍的子清單。 |
| `/trash` 查看刪除紀錄 | [ArchiveTrashPageComponent](../src/pages/archive-trash/ui/archive-trash-page.component.ts) | [範本](../src/pages/archive-trash/ui/archive-trash-page.component.html) 依 `detail.type` 選擇 Archive 或刪除紀錄面板。還原使用 `deletionId`。 |
| `/ontology` 管理 Concept | [ConceptPageComponent](../src/pages/concept/ui/concept-page.component.ts) | `?conceptId=…` 可帶入選取狀態。`selectedNode` 也可由本地點擊改變，[範本](../src/pages/concept/ui/concept-page.component.html) 依節點種類選擇詳情。 |
| `/statistics` 查看數量、容量與分布 | [StatisticsPageComponent](../src/pages/statistics/ui/statistics-page.component.ts) | `overview` 經 [範本](../src/pages/statistics/ui/statistics-page.component.html) 的 `isPending()`、`isError()`、`data()` 分流，適合第一次追 Query。 |

**跨頁入口**　[導覽側欄](../src/app/layouts/app-shell/navigation-sidebar/navigation-sidebar.component.ts) 列出四個固定目的地。全域搜尋從 [AppHeader](../src/widgets/app-header/ui/app-header.component.html) 的 `searchOpen` 進入，由 [AppShell](../src/app/layouts/app-shell/app-shell.component.ts) 的 `isSearchOpen` 控制 [SearchOverlay](../src/widgets/search-overlay/ui/search-overlay.component.html)。搜尋面板是外殼的一部分，沒有獨立路由。

## 從目錄看模組依賴

[前端開發規範](../AGENTS.md) 採用 Feature-Sliced Design（FSD）。以 `widgets/archive-collection/ui/` 為例，`widgets` 是職責層（layer），`archive-collection` 是同一功能範圍（slice），`ui` 是這個範圍內的介面實作（segment）。

| 目錄 | 這一層的職責 | 判讀例子 |
| --- | --- | --- |
| [app/](../src/app/) | 應用程式啟動、跨頁版面、路由與全域服務 | 哪裡建立共用的 `QueryClient`？ |
| [pages/](../src/pages/) | 5 個路由頁面，負責網址、選取狀態及組合畫面 | 同一個點擊在這個頁面要開側欄或換頁？ |
| [widgets/](../src/widgets/) | 6 個畫面區塊，協調資料與多個操作 | 清單何時顯示查詢結果，何時改用排序草稿？ |
| [features/](../src/features/) | 15 個操作或使用情境，涵蓋表單、查詢、寫入、上傳和檔案檢視 | 按下確認後送出什麼資料？`restore-archive` 只提供 Mutation，按鈕在 Widget。 |
| [entities/](../src/entities/) | `archive`、`concept`、`statistics` 的資料存取與查詢，部分也有共用 UI 和事件同步 | 不同畫面讀同一筆 Archive 時使用哪個 key？ |
| [shared/](../src/shared/) | API 用戶端、通用服務、選取 Store、面板、欄數控制及 Panzoom 指令 | 哪個元件提供服務實例？誰在銷毀時清理？ |

下圖的箭頭由**匯入方指向被匯入方**，合併了非測試 TypeScript 中的 `#app/` 匯入，包含型別與動態匯入。每條線代表至少一處引用。讀程式時可以直接沿實際依賴跳層，例如 `pages/statistics` 直接用 `entities/statistics`。

```mermaid
flowchart TD
    A["app"] --> P["pages"]
    A --> W["widgets"]
    A --> E["entities"]
    A --> S["shared"]
    P --> W
    P --> F["features"]
    P --> E
    P --> S
    W --> F
    W --> E
    W --> S
    F --> E
    F --> S
    E --> S
```

找定義時，可先查 [tsconfig.json](../tsconfig.json) 的別名。`#app/*` 對應 `frontend/src/*`，`#generated/*` 對應 `frontend/src/shared/api/*`。遇到 `#app/entities/archive`，打開 [index.ts](../src/entities/archive/index.ts) 看公開匯出，再沿相對路徑找實作。

- `ui/` 放 Component、Directive 與範本。`model/` 放資料型別、Schema、Store 或有生命週期的服務。`lib/` 放該功能共用的輔助函式。
- `query/` 定義讀取方式與快取識別。`mutation/` 處理寫入。`api/` 封裝請求與回應處理。`sync/` 接事件或監聽快取。各功能只設需要的目錄，例如全域搜尋的 Query 由 [features/search](../src/features/search/) 自己管理。
- [angular.json](../angular.json) 指定全域樣式 [tailwind.css](../src/tailwind.css) 與 [styles.scss](../src/styles.scss)。找顏色時分別查 [Tailwind 引入的 tokens](../src/app/shared/styles/tokens.scss) 和 [Optimus 的 AkigumoPreset](../src/app/shared/styles/akigumo.preset.ts)。`p-button`、Drawer、動態對話框等來自 `@openng/optimus-ui`。

[package.json](../package.json) 列出前端使用的套件與版本範圍。閱讀時可先掌握 Angular 22、TanStack Query 5 和 RxJS，再按功能查閱圖形、檔案傳輸與 UI 套件。

## 追蹤資料與畫面更新

先問「誰持有這個值？」Angular 的 `signal` 保存可變狀態，`computed` 由讀取的 Signal 推導值。`linkedSignal` 也容許手動修改，來源改變時再按規則重算。`effect` 用於同步外部行為，例如重設捲動位置。TanStack Query 用 `queryKey` 識別伺服器資料的快取，需要抓取資料時呼叫 `queryFn`。Infinite Query 會把同一組查詢的多頁結果保存在 `data().pages`，Mutation 則用於送出寫入請求。

以 Explorer 的一般瀏覽模式為例，下圖實線表示操作、請求或資料流向。虛線表示另一條可能讓資料失效的事件路徑。

```mermaid
flowchart TD
    T["Toolbar 輸入關鍵字"] -->|model 雙向綁定| F["searchQuery 與其他條件"]
    F --> C["computed filter"]
    C --> Q["injectInfiniteQuery 與 infiniteCollection"]
    Q --> K["QueryClient 依 queryKey 找到查詢"]
    K -->|需要抓取時| R["queryFn → ArchiveApi.query"]
    R --> H["DefaultService → angularHttp → HttpClient"]
    H -->|回應| Z["ArchiveApi 以 Zod 解析並取出 data"]
    Z -->|成功| K
    K -->|data 的 pages| M["mergeArchiveList"]
    M --> V["卡片或列表項目"]
    V -->|archiveClick| P["Explorer 設定 openedArchiveId"]
    P --> D["側欄以 ArchiveQuery.detail 查單筆"]
    B["SseBrokerService"] -.->|ARCHIVE_CHANGED| S["ArchiveSync 驗證 payload"]
    S -.->|有效時使 archive 查詢失效| K
```

**怎麼驗證這張圖**　同時打開 [工具列範本](../src/widgets/archive-collection/ui/archive-collection-toolbar/archive-collection-toolbar.component.html)、[清單元件](../src/widgets/archive-collection/ui/archive-collection.component.ts) 和 [archive.key.ts](../src/entities/archive/query/archive.key.ts)。改欄數只改 `columnCount`，它沒有進入 `filter`。改關鍵字會改變 `filter.search`，但前後空白會被 `trim()` 去掉。若想判斷是否真的發出請求，再看 Network 的 `/api/v1/archive/query`。非 `FILE_CONTAINER` 項目的[封面查詢](../src/entities/archive/query/archive-preview.query.ts) 也使用這個端點，應一起比對 `scope`、`pageSize` 和 `cursor`。

### 找到資料進出前端的位置

| 情境 | 程式中的分工 |
| --- | --- |
| 一般 API | [Orval 設定](../orval.config.ts) 指定 Angular 用戶端與 Zod 產物。[DefaultService](../src/shared/api/default/default.service.ts) 呼叫 [angularHttp](../src/shared/api/angular-http.ts)，以 RxJS `firstValueFrom` 將 HttpClient 的 Observable 轉為 Promise。開發環境的 `/api/**` 轉送設定在 [proxy.conf.json](../proxy.conf.json)。 |
| 回應格式 | [ArchiveApi.query()](../src/entities/archive/api/archive.api.ts) 會用產生的 Zod Schema 解析回應，[SearchApi.search()](../src/features/search/api/search.api.ts) 直接回傳用戶端結果。遇到 HTTP 成功但 Query 失敗，先確認該路徑有沒有執行 `.parse()`。 |
| 本地狀態 | `input` 接值、`output` 回報事件、`model` 支援雙向綁定。另有 [SelectionStore](../src/shared/model/selection-store/selection.store.ts)，由垃圾桶頁面的 `providers` 提供，與 Query 快取分開。 |
| 圖片、下載與上傳 | [getArchiveImageUrl()](../src/entities/archive/lib/archive-image.ts) 產生 `/api/v1/raw/…`，檢視器以連結下載原檔。上傳先透過 API 建立 intent，檔案內容由 Uppy 和 Tus 傳送。 |

### 寫入成功後誰會刷新畫面

快取失效表示資料需要重新確認。判斷畫面何時更新，還要查該 Query 是否啟用、是否重新請求，以及回來的資料內容。

| 觸發點 | 前端能確認的行為 |
| --- | --- |
| 建立、加入、刪除、排序、還原 Archive | 這五個 Mutation 在 `onSuccess` 對 `archiveQueryKey` 呼叫 `invalidateQueries`。可對照 [Archive 整合測試](../src/app/archive-mutation.spec.ts)。 |
| 建立、編輯、刪除 Concept，以及新增、移除 Archive 關聯或新增 Pair | API 解析含 `workflowId` 的 202 回應。這些 Mutation 沒有在受理時直接刷新快取。可對照 [Concept 整合測試](../src/app/concept-mutation.spec.ts)。 |
| Server-Sent Events（SSE） | [SseBrokerService.listen()](../src/shared/services/sse-broker.service.ts) 以 URL 共用 `EventSource`，依訊息的 `type` 分派。[ArchiveSync](../src/entities/archive/sync/archive.sync.ts) 處理 `ARCHIVE_CHANGED`、`ARCHIVE_DELETED`、`GRAPH_CHANGED`，使 `["archive"]` 失效。[ConceptSync](../src/entities/concept/sync/concept.sync.ts) 處理 `CONCEPT_DELETED`、`GRAPH_CHANGED`，驗證後使 `["concept"]`、`["search"]` 失效。 |

判讀「已送出但清單沒變」時，把寫入回應、`/api/v1/stream` 收到的事件、後續讀取請求分開看。這兩個 Sync 都沒有按 `workflowId` 配對事件，也沒有直接使 `["statistics"]` 失效。

## 功能清單與撰寫順序

第 01～04 章已有詳細導讀，可點選章名閱讀。第 05～17 章列出預計檔名及原始碼起點。編號是建議撰寫順序，難度依同時要追的狀態、請求與外部元件數量估計。

### 從導航到第一次讀取

統計頁只需要一個 Query，適合拿來認識共用的讀取流程。接著讀預設首頁，練習把區域狀態、伺服器資料和頁面導航分開。

| 主題與檔名 | 難度 | 操作與核心問題 | 原始碼起點 |
| --- | --- | --- | --- |
| [**01 啟動與導航**](01-app-shell.md) | 中 | 啟動、切換側欄、跨頁與返回。直接開啟詳情時，誰決定返回哪裡？ | [AppShellComponent](../src/app/layouts/app-shell/app-shell.component.ts) → [NavigationHistoryService.goBack()](../src/shared/services/navigation-history.service.ts) |
| [**02 統計總覽**](02-statistics.md) | 低 | 查看統計。如何從載入、失敗走到數字、百分比和檔案容量？ | [StatisticsQuery.overview()](../src/entities/statistics/query/statistics.query.ts) → [StatisticsApi.getOverview()](../src/entities/statistics/api/statistics.api.ts) → [FileSizePipe.transform()](../src/pages/statistics/ui/file-size.pipe.ts) |
| [**03 瀏覽與篩選**](03-explorer.md) | 中 | 搜尋、篩選、排序、切換格狀與列表。哪些操作改變查詢，哪些只改變排版？ | [工具列的 model](../src/widgets/archive-collection/ui/archive-collection-toolbar/archive-collection-toolbar.component.ts) → [清單的 filter](../src/widgets/archive-collection/ui/archive-collection.component.ts) → [清單範本](../src/widgets/archive-collection/ui/archive-collection.component.html) |
| [**04 詳情與子檔案**](04-archive-detail.md) | 中 | 單擊開側欄、雙擊進詳情，切換資訊、內容與子檔案。兩個檢視如何共用資料？ | [ArchiveDetailPanelComponent](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.ts) 與 [ArchiveDetailComponent 範本](../src/widgets/archive-detail/ui/archive-detail/archive-detail.component.html) → [ArchiveQuery.detail()](../src/entities/archive/query/archive.query.ts) |

### 優先拆解多個功能共用的非同步行為

清單、懸停預覽、建立與加入 Archive 的對話框、手動排序都會用到 `infiniteCollection()`，但參數不同。先理解分頁資料如何進出快取，再用一次寫入追查刷新時機。

| 主題與檔名 | 難度 | 操作與核心問題 | 原始碼起點 |
| --- | --- | --- | --- |
| **分頁與預抓** `05-archive-pagination.md` | 高 | 按上一頁、連續捲動、快速折返。如何區分畫面保留的頁面與背景預抓的結果？cursor 失效如何恢復？ | [loadCollectionPage()](../src/widgets/archive-collection/ui/archive-collection.component.ts) → [infiniteCollection()](../src/entities/archive/query/archive-collection.query.ts) → [ArchivePrefetch](../src/entities/archive/query/archive-prefetch.query.ts) → [registerArchiveCursorRecovery()](../src/entities/archive/sync/archive-cursor-recovery.ts) |
| **建立與加入** `06-archive-membership.md` | 中 | 建立新 Archive 或加入既有項目。瀏覽中的 `scope`、選定的父層與提交對象有何差別？ | [CreateArchiveDialogComponent](../src/features/create-archive/ui/create-archive-dialog.component.ts) 的 `canSelectParent()` 與 [AttachArchiveDialogComponent](../src/features/attach-archive/ui/attach-archive-dialog.component.ts) 的 `submit()` |
| **寫入與事件同步** `07-write-and-sync.md` | 高 | 送出後等畫面變更。如何辨認 Mutation 觸發的重新查詢、SSE 通知及可能重疊的請求？ | [injectCreateArchiveMutation()](../src/features/create-archive/mutation/create-archive.mutation.ts) 與 [injectCreateConceptMutation()](../src/features/create-concept/mutation/create-concept.mutation.ts) → [SSE 分派](../src/shared/services/sse-broker.service.ts) → [兩種同步服務的啟動測試](../src/app/app.spec.ts) |

### 回到 Archive 的個別操作

先把分頁與寫入規則套回預覽和排序，再讀使用不同識別碼、瀏覽器事件或檔案傳輸方式的功能。

| 主題與檔名 | 難度 | 操作與核心問題 | 原始碼起點 |
| --- | --- | --- | --- |
| **封面與懸停預覽** `08-archive-preview.md` | 高 | 顯示封面、懸停開窗、滾輪循環換圖。關窗後舊請求回來會怎樣？ | [ArchiveItemView](../src/entities/archive/ui/archive-item/archive-item-view.ts) → [CDK Overlay 指令](../src/shared/ui/overlay-panel/overlay-panel.directive.ts) 與 [XState 狀態機](../src/shared/ui/overlay-panel/overlay-panel.machine.ts) → [injectArchivePreviewModel()](../src/entities/archive/ui/archive-item/archive-preview.model.ts) |
| **手動排序** `09-reorder-archive.md` | 高 | 啟用手動排序、用 Angular CDK 拖曳、取消或儲存。為什麼要核對完整 ID 順序？ | [ReorderArchiveComponent](../src/features/reorder-archive/ui/reorder-archive.component.ts) 的 `canStart`、`start()`、`move()`、`save()` → [排序 Mutation](../src/features/reorder-archive/mutation/reorder-archive.mutation.ts) |
| **刪除與還原** `10-archive-trash.md` | 中 | 刪除、展開紀錄、查看其中的 Archive、還原。刪除時的父層、Archive ID 和刪除紀錄 ID 用在哪裡？ | [onConfirm()](../src/features/delete-archive/ui/delete-archive-dialog.component.ts) → [ArchiveTrashComponent](../src/widgets/archive-trash/ui/archive-trash/archive-trash.component.ts) → [onRestore()](../src/widgets/archive-trash/ui/archive-deletion-detail-panel/archive-deletion-detail-panel.component.ts) → [還原 Mutation](../src/features/restore-archive/mutation/restore-archive.mutation.ts) |
| **檔案檢視器** `11-file-viewer.md` | 中 | 查看、縮放圖片、拖動小地圖與下載。切換 `fileId` 時哪些狀態和事件監聽要重設？ | [ViewArchiveFileComponent](../src/features/view-archive-file/ui/view-archive-file.component.ts) → [Fancyapps Panzoom 指令](../src/shared/lib/panzoom/panzoom.directive.ts) → [getMinimapGeometry()](../src/features/view-archive-file/ui/archive-minimap/minimap-geometry.ts) |
| **拖放上傳** `12-upload.md` | 高 | 拖入檔案或目錄。如何遍歷目錄、保留相對路徑、建立 intent，再用同一個 ID 排入 Tus 上傳？ | [UploadDropDirective.onDrop()](../src/features/upload-file/ui/upload-drop.directive.ts) → [UploadFileService.addFilesFromDataTransfer()](../src/features/upload-file/model/upload-file.service.ts) → `uploadFileList()` |

### 從全域搜尋進入 Concept 與關係圖

以一筆搜尋結果帶入 `conceptId`，再追選取、編輯、關聯和圖形呈現。最後比較兩種圖的資料來源，避免把不同的節點和邊套在一起。

| 主題與檔名 | 難度 | 操作與核心問題 | 原始碼起點 |
| --- | --- | --- | --- |
| **全域搜尋** `13-global-search.md` | 中 | 從頂欄搜尋 Archive 或 Concept，選擇結果後導航。輸入值、延遲後的查詢值與 URL 如何對應？ | [SearchPanelComponent.onResultSelect()](../src/features/search/ui/search-panel.component.ts) 與 [SearchQuery.results()](../src/features/search/query/search.query.ts) |
| **Concept 管理** `14-concept-management.md` | 中 | 搜尋、選取、查看引用此 Concept 的 Archive，新增、編輯與刪除 Concept。清單資料與關係回應如何補足詳情？ | [ConceptDetailComponent](../src/pages/concept/ui/concept-detail/concept-detail.component.ts) → [引用清單](../src/features/view-concept-archive/ui/view-concept-archive.component.ts)，另讀[新增](../src/features/create-concept/ui/create-concept-dialog.component.ts)、[編輯](../src/features/edit-concept/ui/edit-concept-dialog.component.ts)、[刪除](../src/features/delete-concept/ui/delete-concept-dialog.component.ts)對話框 |
| **直接關聯** `15-archive-concepts.md` | 中 | 從 Archive 選既有 Concept 或建立新草稿，排除已直接關聯的項目。哪一類關聯會顯示移除按鈕？ | [injectArchiveConceptDialogs()](../src/widgets/archive-detail/lib/archive-concept-dialogs.ts) → [新增關聯](../src/features/add-archive-concept/ui/add-archive-concept-dialog.component.ts) 與 [ArchiveInfo 範本](../src/widgets/archive-detail/ui/archive-info/archive-info.component.html) → [onRemove()](../src/features/remove-archive-concept/ui/remove-archive-concept.component.ts) |
| **Concept Pair** `16-concept-pairs.md` | 高 | 選 Statement 和多個 Value，累積多組 Pair 後提交。跨頁選取、草稿與 `resetKey` 如何配合？ | [Statement 選擇器](../src/features/add-archive-concept-pair/ui/select-statement-concept/select-statement-concept.component.ts) 與 [Value 選擇器](../src/features/add-archive-concept-pair/ui/select-value-concept/select-value-concept.component.ts) → [addPair()、submit()](../src/features/add-archive-concept-pair/ui/add-archive-concept-pair-dialog.component.ts) |
| **Concept 關係圖** `17-concept-graph.md` | 高 | 瀏覽根節點、鄰居與詳情關係圖。哪些資料會變成 Statement 節點，哪些會變成邊？點擊後誰更新選取？ | [ConceptGraphComponent](../src/pages/concept/ui/concept-graph/concept-graph.component.ts) 與 [ConceptQuery](../src/entities/concept/query/concept.query.ts) → [mapResolverToElements() 與 toRelationshipElements()](../src/pages/concept/model/relationship.adapter.ts) → [Cytoscape 與 cola 版面配置](../src/widgets/concept-explorer/ui/concept-explorer.component.ts) |

## 建議閱讀順序

第一次通讀可依上面的章號前進。每次先在 HTML 找操作綁定，再到 TypeScript 找狀態由誰更新，順著 Query 或 Mutation 看到 API，最後回到範本核對載入、錯誤與成功分支。遇到特定問題時，可用下列順序縮小範圍。

| 想解決的問題 | 章號 | 適合搭配閱讀的測試與觀察點 |
| --- | --- | --- |
| 第一次接手，要能獨立追一筆讀取 | 01 → 02 → 03 → 04 | [路由測試](../src/app/app.routes.spec.ts) 分別核對首頁轉向、Archive ID 與標題切換、統計查詢時機。[統計頁測試](../src/pages/statistics/ui/statistics-page.component.spec.ts) 核對容量與各類型的比例。 |
| 為何尚未翻頁就看見多筆請求？ | 03 → 05 → 08 | [清單 Query 測試](../src/entities/archive/query/archive-collection.query.spec.ts) 比對已預抓和已顯示的頁面。[預覽測試](../src/entities/archive/ui/archive-item/archive-preview.model.spec.ts) 追蹤連續滾輪與關閉後重開。 |
| 排序、刪除或還原後畫面不符預期 | 03 → 05 → 06 → 07，再選 09 或 10 | [清單元件測試](../src/widgets/archive-collection/ui/archive-collection.component.spec.ts) 說明排序前如何核對 ID。[垃圾桶頁面測試](../src/pages/archive-trash/ui/archive-trash-page.component.spec.ts) 檢查還原後關閉哪個面板。 |
| 檔案已拖入，卻看不到圖片 | 12 → 07 → 04 → 11 | [拖放測試](../src/features/upload-file/ui/upload-drop.directive.spec.ts) 看 intent ID 與排入上傳的 ID。[檢視器測試](../src/features/view-archive-file/ui/view-archive-file.component.spec.ts) 看 `fileId` 改變後的狀態重設。 |
| 從搜尋點進 Concept 後，清單、詳情與圖不一致 | 13 → 14 → 17。若剛修改關聯，再看 15、16、07 | [頁面測試](../src/pages/concept/ui/concept-page.component.spec.ts) 追 `selectedNode`，[轉換測試](../src/pages/concept/model/relationship.adapter.spec.ts) 看節點與邊的 ID，[同步測試](../src/entities/concept/sync/concept.sync.spec.ts) 核對失效範圍。 |

## 維護時先核對的邊界

以下將靜態閱讀能確認的現況與需要在瀏覽器或伺服器驗證的影響分開。後一欄是排查方向，尚未判定為缺陷。

| 程式可以確認的事實 | 可能影響與驗證方式 |
| --- | --- |
| [Explorer](../src/pages/explorer/ui/explorer-page.component.html) 有綁定清單的單擊與雙擊事件。[詳情頁的子清單](../src/pages/archive-detail/ui/archive-detail-page.component.html) 只傳 `scope`。 | 若子項目雙擊沒有導航，先看父層是否接收 `archiveDoubleClick`。只檢查卡片的 `emit()` 會漏掉這一段。 |
| [UploadFileService.uploadFileList()](../src/features/upload-file/model/upload-file.service.ts) 建立 intent 時固定傳 `parent: { type: "ROOT" }`。 | 在子清單拖放時，先查 Network 的 intent 請求內容，再核對後端實際建立的關係。 |
| [ArchiveDetailPanelComponent](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.ts) 的 `parent` 是可選輸入，產生的 [DeleteApiV1ArchiveBody](../src/shared/api/model/deleteApiV1ArchiveBody.ts) 要求 `parent`。Explorer 傳入 `ROOT`，垃圾桶和 Concept 頁面的 Archive 面板沒有傳入。 | 從不同頁面開啟刪除對話框時，先在 `onDelete()` 與 `onConfirm()` 設中斷點核對父層值。可在送出前停止。 |
| [全域搜尋](../src/features/search/ui/search-panel.component.ts) 有 300 ms debounce，[Concept 清單搜尋](../src/entities/concept/lib/concept-search.ts) 有 250 ms，Archive 工具列直接更新 `searchQuery`。 | 若連打文字時請求次數不同，先確認輸入框屬於哪個功能，再比對實際關鍵字與 query key。 |
| [垃圾桶 Widget](../src/widgets/archive-trash/ui/archive-trash/archive-trash.component.ts) 有 `selectionMode`，預設為 `false`。目前頁面沒有開啟它。卡片展開時讀取 [selectedArchiveList](../src/widgets/archive-trash/ui/archive-deletion-card/archive-deletion-card.component.html)。 | 看到 `SelectionStore` 或 [TRASH_CHILDREN 查詢定義](../src/entities/archive/query/archive-trash.query.ts) 時，先找實際呼叫點，再判斷畫面是否支援多選或另載子項目。 |

### 單章的閱讀與驗證方式

閱讀時，從一個可重現的操作開始，先補足涉及的 Angular、TypeScript 或 TanStack Query 概念，再對照原始碼、範本和測試。複雜流程會用具體輸入和 Mermaid 時序圖或狀態圖說明初始化、更新、重設、錯誤與競態，並標清已確認的行為、推測的設計意圖和潛在問題。

章末會列出除錯檢查點、修改時受影響的模組、原始碼閱讀順序、3～5 題附參考答案與程式位置的理解檢查，以及一個小型修改練習。
