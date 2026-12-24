# 前端測試報告

2026-12-19 的工作區快照。檔案與數量以開始時實際存在的測試為基準，包含工作區尚未提交的測試。[核心測試導讀](./testing.md)說明執行指令、案例、替身及失敗排查。

## 結果

| 檢查 | 原有基準 | 完成後 |
| --- | ---: | ---: |
| 測試檔案 | 22 | 41 |
| 通過 | 60 | 130 |
| 失敗 | 0 | 0 |
| 跳過 | 0 | 0 |
| Statements | 82.81% (1826/2205) | 94.10% (2075/2205) |
| Branches | 79.84% (1117/1399) | 89.92% (1258/1399) |
| Functions | 78.21% (481/615) | 92.35% (568/615) |
| Lines | 82.30% (1512/1837) | 94.44% (1735/1837) |

相較原有基準，測試淨增 70 項，包含把原先一項路由與統計整合測試拆成六個獨立案例。沿用 Angular TestBed、Vitest、jsdom、TanStack Angular Query 與 V8。基準與最終覆蓋率使用同一份 [Angular 設定](../angular.json)，保留既有排除項目，包括產生的 API 程式碼。未調整正式程式、相依套件或測試工具。測試以本機替身或 Angular HTTP 測試機制取代後端。

- 路由與統計頁的 6 項測試單獨執行通過。最終以 `npm run test:coverage --workspace frontend` 執行完整套件，130 項通過、0 項失敗。
- `node_modules/.bin/tsc --noEmit -p frontend/tsconfig.app.json` 與 `node_modules/.bin/tsc --noEmit -p frontend/tsconfig.spec.json` 都通過。
- 本次新增或修改的 26 個測試檔通過 Biome 檢查。
- 另以 TypeScript 在記憶體中分別移除 Mock 回應的 `currentFileId`、`hasNextPage` 和 `totalSize`。路由與統計頁測試的四處缺漏都被編譯器攔下。檢查依據為工作區目前產生的 API 型別。

### 依 FSD 目錄彙總

下表以 `coverage-summary.json` 各來源檔的 covered 與 total 分別加總後相除，四捨五入到小數第二位。根目錄的 `main.ts` 獨立列出。沒有可計算的分支時以「—」表示。

| 目錄 | Statements | Branches | Functions | Lines |
| --- | ---: | ---: | ---: | ---: |
| shared | 97.05% | 95.28% | 95.08% | 97.45% |
| entities | 96.91% | 95.54% | 96.95% | 97.39% |
| features | 93.63% | 86.84% | 94.76% | 93.33% |
| widgets | 93.23% | 89.03% | 86.75% | 94.03% |
| pages | 91.00% | 84.09% | 82.22% | 93.71% |
| app | 87.10% | 95.24% | 77.78% | 84.00% |
| main.ts | 0.00% | — | 0.00% | 0.00% |

### 新增 19 個測試檔

路徑以 `frontend/src/` 為起點。

| 檔案 | 主要情境 |
| --- | --- |
| [`app/archive-browsing.spec.ts`](../src/app/archive-browsing.spec.ts) | 真實浮層滾輪、重疊分頁、換檔後以 ID 定位、多選與重排 |
| [`app/archive-delete-restore.spec.ts`](../src/app/archive-delete-restore.spec.ts) | 同步掛載清單和回收桶、未掛載詳情失效、還原失敗及重試 |
| [`app/layouts/app-shell/app-shell.component.spec.ts`](../src/app/layouts/app-shell/app-shell.component.spec.ts) | 側欄、搜尋防抖與導頁、背景點擊關閉 |
| [`entities/archive/api/archive.api.spec.ts`](../src/entities/archive/api/archive.api.spec.ts) | 游標錯誤分類、回應驗證、批次 ID 順序 |
| [`entities/archive/query/archive-prefetch.query.spec.ts`](../src/entities/archive/query/archive-prefetch.query.spec.ts) | 方向隔離、重複游標、整條鏈的過期邊界 |
| [`entities/archive/sync/archive.sync.spec.ts`](../src/entities/archive/sync/archive.sync.spec.ts) | 有效及無效廣播、詳情和回收桶失效、解除註冊 |
| [`entities/concept/lib/concept-search.spec.ts`](../src/entities/concept/lib/concept-search.spec.ts) | 連續編輯、去空白及清空 |
| [`features/add-archive-concept-pair/ui/add-archive-concept-pair-dialog.component.spec.ts`](../src/features/add-archive-concept-pair/ui/add-archive-concept-pair-dialog.component.spec.ts) | 父子元件共用查詢、重複值、JSON、草稿重試與受理事件 |
| [`features/create-archive/ui/create-archive-dialog.component.spec.ts`](../src/features/create-archive/ui/create-archive-dialog.component.spec.ts) | 父層限制、切換類型、返回上一層及提交 |
| [`features/delete-archive/ui/delete-archive-dialog.component.spec.ts`](../src/features/delete-archive/ui/delete-archive-dialog.component.spec.ts) | 禁止空批次與重送、取消、失敗保留及成功通知 |
| [`features/upload-file/model/upload-file.service.spec.ts`](../src/features/upload-file/model/upload-file.service.spec.ts) | 多批目錄、巢狀同名檔、空檔、intent 失敗及重試 |
| [`features/view-archive-file/ui/archive-minimap/archive-minimap.component.spec.ts`](../src/features/view-archive-file/ui/archive-minimap/archive-minimap.component.spec.ts) | 點擊位移、指標捕捉與取消、替換檢視器及清理 |
| [`pages/statistics/ui/file-size.pipe.spec.ts`](../src/pages/statistics/ui/file-size.pipe.spec.ts) | 容量單位、截斷與超過安全整數的位元組 |
| [`pages/statistics/ui/statistics-page.component.spec.ts`](../src/pages/statistics/ui/statistics-page.component.spec.ts) | 依區塊與標籤核對 File 總容量、WORK 零分母，以及不同類型的百分比與四捨五入 |
| [`shared/model/selection-store/selection.store.spec.ts`](../src/shared/model/selection-store/selection.store.spec.ts) | 單選、多選、批次去重、集合快照 |
| [`shared/services/sse-broker.service.spec.ts`](../src/shared/services/sse-broker.service.spec.ts) | 同網址共用連線、訊息分流、壞訊息、重連與 SSR |
| [`shared/ui/overlay-panel/overlay-panel.directive.spec.ts`](../src/shared/ui/overlay-panel/overlay-panel.directive.spec.ts) | 延遲開關、跨浮層移動、互斥、停用與銷毀 |
| [`widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.spec.ts`](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.spec.ts) | 重試、直接關聯、晚到回應、三種對話框輸入與關閉 |
| [`widgets/concept-explorer/ui/concept-explorer.component.spec.ts`](../src/widgets/concept-explorer/ui/concept-explorer.component.spec.ts) | 同 ID 不同節點型別、無效節點、重建後選取與銷毀 |

### 補充 7 個既有測試檔

| 檔案 | 補充情境 |
| --- | --- |
| [`app/app.routes.spec.ts`](../src/app/app.routes.spec.ts) | 使用完整路由表，分開驗證首頁轉向、Archive ID 與標題更新、統計查詢首次進頁只觸發一次 |
| [`entities/archive/query/archive-collection.query.spec.ts`](../src/entities/archive/query/archive-collection.query.spec.ts) | 查詢鍵隔離、前頁失敗、共用預載、手動更新、移除與重建 |
| [`entities/concept/query/concept.query.spec.ts`](../src/entities/concept/query/concept.query.spec.ts) | 雙分支根節點分頁、錯誤操作封包、列表搜尋隔離 |
| [`features/upload-file/ui/upload-drop.directive.spec.ts`](../src/features/upload-file/ui/upload-drop.directive.spec.ts) | 拖曳深度、非檔案事件、停用與重設 |
| [`widgets/archive-collection/ui/archive-collection.component.spec.ts`](../src/widgets/archive-collection/ui/archive-collection.component.spec.ts) | 工具列篩選正規化、過時分頁、手動排序失敗與重試 |
| [`widgets/archive-trash/ui/archive-trash/archive-trash.component.spec.ts`](../src/widgets/archive-trash/ui/archive-trash/archive-trash.component.spec.ts) | 選取刪除紀錄、單一展開、子項目事件隔離 |
| [`entities/archive/ui/archive-item/archive-preview.model.spec.ts`](../src/entities/archive/ui/archive-item/archive-preview.model.spec.ts) | 空白首頁、重複游標、等待中切換父層 |

## 潛在問題與建議

下列事項未修改正式行為。以測試重現的前端現象和仍需確認的產品規則分開說明。

1. **拖放失敗可能產生未處理的 Promise 拒絕。** [服務](../src/features/upload-file/model/upload-file.service.ts) 在 try 區塊之前驗證整批資料。測試已確認一個零位元組檔案就會讓整批拒絕，沒有建立 intent。[拖放指令](../src/features/upload-file/ui/upload-drop.directive.ts) 用 void 呼叫服務，沒有接住這個拒絕。讀取目錄失敗也可能走相同路徑。建議把掃描和驗證納入錯誤處理，決定整批停止或跳過不合格項目，再補畫面提示測試。
2. **部分詳情面板缺少刪除所需的父層。** [刪除請求型別](../src/shared/api/model/deleteApiV1ArchiveBody.ts) 要求 parent，[面板](../src/widgets/archive-detail/ui/archive-detail-panel/archive-detail-panel.component.ts) 卻允許省略。[回收桶](../src/pages/archive-trash/ui/archive-trash-page.component.html)與 [Ontology](../src/pages/concept/ui/concept-page.component.html) 開啟 Archive 面板時都沒有綁定 parent。建議在沒有明確父層時停用刪除或要求選取關係，避免猜測 ROOT。此次未向後端提交任何刪除請求。
3. **子清單的上傳目的地需要確認。** [清單](../src/widgets/archive-collection/ui/archive-collection.component.html) 同時用於根目錄及子層，但上傳服務建立 intent 固定指定 ROOT。若產品預期拖到哪裡就加入哪裡，建議由呼叫端傳入 scope，並驗證兩種父層的請求內容。
4. **快取清除和傳輸取消有不同的生命週期。** [ArchiveCollectionQuery](../src/entities/archive/query/archive-collection.query.ts) 會丟棄舊預載並停止延伸，其 [API](../src/entities/archive/api/archive.api.ts) 沒有接收 AbortSignal。測試已確認舊資料不污染新查詢，實際傳輸仍可能完成。若快速切換產生過量流量，先量測請求，再評估支援取消的傳輸方式。
5. **多選功能的頁面接線與移除規則仍需決定。** 測試宿主將 SelectionStore 接到清單，也直接啟用回收桶 Widget 的多選輸入。正式頁面沒有啟用這兩個模式。資料重排會保留同一 ID 的選取，Store 本身不監聽資料移除。建議分開定義「暫時不在本頁」與「已刪除」時如何維護選取，避免跨頁誤清空。
6. **還原失敗缺少畫面提示。** 整合測試驗證還原失敗時面板保留並能重試。[還原面板範本](../src/widgets/archive-trash/ui/archive-deletion-detail-panel/archive-deletion-detail-panel.component.html) 僅顯示進行中狀態，建議補上可讀的錯誤訊息和重試提示。

## 未涵蓋範圍與後續順序

| 優先 | 後續測試 | 目前限制 |
| --- | --- | --- |
| 高 | 缺少 parent 時的刪除保護、非法檔案與目錄讀取失敗時的使用者提示、還原錯誤訊息 | 需先決定業務行為或補上畫面處理，避免把疑似缺陷固定成規格 |
| 高 | 父層範圍切換後加入既有 Archive、Concept 多頁搜尋保留勾選、複雜關係方向與編輯衝突 | 既有案例涵蓋部分 Mutation 與圖轉換，仍未窮舉完整對話框組合 |
| 中 | 真實瀏覽器中連續捲動、浮層定位與焦點、拖放目錄、觸控縮放及圖譜排版 | jsdom 沒有完整排版與 Canvas，現有測試固定幾何值或使用 headless 模式 |
| 中 | SSE 斷線重連與亂序事件、伺服器實際游標期限、Tus 斷點續傳、工作流完成後一致性 | 本次隔離後端，未驗證實際串流、傳輸與持久化。可先用可控的協定替身補測 |
| 中 | 從 main.ts 啟動、完整 app.config 提供者、真正的懶載入與返回流程 | TestBed 使用測試用提供者與路由，無法驗證整個部署環境或瀏覽器啟動 |
