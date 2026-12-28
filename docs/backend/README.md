# Akigumo 後端技術設計索引

從[架構總覽](ARCHITECTURE.md)追蹤一筆操作如何跨服務執行，從[資料模型](DATA_MODEL.md)查詢欄位、權威來源及圖關係。維護方式見[文件規範](DOCUMENTATION_STANDARD.md)，已知落差及驗收紀錄見[差異與待決事項](REVIEW.md)。

## 閱讀路徑

- 查詢與排序可依序閱讀[直接歸屬](modules/archive/archive-parents.md)、[清單游標](modules/archive/archive-query.md)、[完整順序](modules/archive/archive-order.md)與[批次重排](modules/archive/archive-reorder.md)。
- 追查刪除應同時核對[刪除批次](modules/archive/archive-delete.md)、[垃圾桶](modules/archive/archive-trash.md)、[還原核銷](modules/archive/archive-restore.md)與[圖結果](modules/graph/graph-result.md)。
- 檔案從[上傳計畫](modules/archive/archive-upload.md)進入[逐檔整合](modules/archive/archive-integration.md)，經[圖同步](modules/graph/graph-sync.md)決定顯示版本，最後由[檔案服務](modules/system/archive.md)傳輸。
- 查詢命中差異可對照[直接關聯](modules/archive/archive-concept.md)、[鍵值版本](modules/ontology/ontology-pair.md)、[等價群](modules/ontology/ontology-equivalence.md)、[搜尋投影](modules/search/sync.md)與[候選排序](modules/search/global-search.md)。

## 覆蓋範圍

以 [src/modules](../../backend/src/modules) 的八個領域、41 個直接子目錄為盤點單位，每個子目錄一頁。共用契約、圖查詢片段、索引、背景工作及未掛載實作均列入。多操作模組在同頁分述。共 46 筆業務方法與路徑宣告，45 筆由[現行入口](../../backend/src/app/register-modules.ts)掛載。17 個 XState 機器定義中註冊 16 個，另有獨立管理的上傳計畫。

表內路徑省略 `/api/v1`。共用的文件、Tus 與 SSE 路由另見[架構](ARCHITECTURE.md)。點選領域入口可比對 capability 註冊。圖同步的 15 個任務與 14 個 Python 操作另有[對照表](modules/graph/graph-sync.md)。

### [activity](../../backend/src/modules/activity/index.ts)（4）

| 設計文件 | 子目錄 | HTTP 或內部職責 |
|---|---|---|
| [曝光紀錄](modules/activity/archive-impression.md) | `archive-impression` | `POST /activity/impressions/batch`、`POST /activity/impressions/list` |
| [活動分頁與可用性](modules/activity/shared.md) | `shared` | 為活動列補上目前名稱與可用性，統一歷史型清單的續頁判定。 |
| [觀看工作階段歷史](modules/activity/viewing-history.md) | `viewing-history` | `POST /activity/history` |
| [續看進度與工作階段寫入](modules/activity/viewing-progress.md) | `viewing-progress` | `POST /activity/progress/list`、`POST /activity/progress/save` |

### [archive](../../backend/src/modules/archive/index.ts)（18）

| 設計文件 | 子目錄 | HTTP 或內部職責 |
|---|---|---|
| [多父掛接與候選預覽](modules/archive/archive-attach.md) | `archive-attach` | `POST /archive/attach`、`POST /archive/attach/candidates`、`GET /archive/attach/{workflowId}` |
| [概念反向引用](modules/archive/archive-by-concept.md) | `archive-by-concept` | `POST /archive/reference` |
| [單筆與批次詳情](modules/archive/archive-by-id.md) | `archive-by-id` | `POST /archive/id`、`POST /archive/id/batch` |
| [直接概念關聯與集合差異](modules/archive/archive-concept.md) | `archive-concept` | `POST /archive/concept`、`PATCH /archive/concept/batch`、`GET /archive/concept/batch/{workflowId}` |
| [Archive 鍵值敘述](modules/archive/archive-concept-pair.md) | `archive-concept-pair` | `POST /archive/concept-pair` |
| [獨立移除直接概念](modules/archive/archive-concept-remove.md) | `archive-concept-remove` | `POST /archive/concept-remove`、`POST /archive/concept-remove/batch` |
| [封面群組與候選圖片](modules/archive/archive-cover.md) | `archive-cover` | `POST /archive/cover`、`POST /archive/cover/update` |
| [建立 Archive](modules/archive/archive-create.md) | `archive-create` | `POST /archive/create` |
| [將歸屬移入垃圾桶](modules/archive/archive-delete.md) | `archive-delete` | `DELETE /archive` |
| [逐檔分派、轉檔與正式儲存](modules/archive/archive-integration.md) | `archive-integration` | 將檔案清單分派為可獨立追蹤的 Workflow，處理解壓、影像轉檔、搬入正式儲存與完成通知。 |
| [完整子項順序](modules/archive/archive-order.md) | `archive-order` | `POST /archive/order-list` |
| [直接歸屬查詢](modules/archive/archive-parents.md) | `archive-parents` | `POST /archive/parents` |
| [Archive 清單與雙向游標](modules/archive/archive-query.md) | `archive-query` | `POST /archive/query` |
| [批次重排與位置鍵](modules/archive/archive-reorder.md) | `archive-reorder` | `POST /archive/reorder`、`GET /archive/reorder/{workflowId}` |
| [批次還原與帳本核銷](modules/archive/archive-restore.md) | `archive-restore` | `POST /archive/restore` |
| [垃圾桶批次與子樹](modules/archive/archive-trash.md) | `archive-trash` | `POST /archive/trash/query` |
| [上傳計畫、確認與回復](modules/archive/archive-upload.md) | `archive-upload` | `POST /archive/intent`、`POST /archive/upload-plan` |
| [Archive 共用契約與檔案格式](modules/archive/schema.md) | `schema` | 統一父節點、批次 ID、上傳目標和檔案格式的表示。 |

### [graph](../../backend/src/modules/graph/index.ts)（3）

| 設計文件 | 子目錄 | HTTP 或內部職責 |
|---|---|---|
| [共用圖查詢片段](modules/graph/cypher.md) | `cypher` | 組合父節點、歸屬、Concept 與 Statement 的 Cypher 條件。 |
| [圖結果回寫與變更通知](modules/graph/graph-result.md) | `graph-result` | 將 Python 結果轉為可持久化的工作，成功時發布圖變更提示。 |
| [Graph Sync 任務與 Python 執行](modules/graph/graph-sync.md) | `graph-sync` | 把業務 Workflow 的圖 Intent 轉換為有版本的操作，透過 Redis Streams 送至 Python 執行。 |

### [ontology](../../backend/src/modules/ontology/index.ts)（10）

| 設計文件 | 子目錄 | HTTP 或內部職責 |
|---|---|---|
| [Concept 直接關聯定義（未掛載）](modules/ontology/ontology-association.md) | `ontology-association` | **未掛載** `POST /ontology/association` |
| [Concept 軟刪除](modules/ontology/ontology-delete.md) | `ontology-delete` | `DELETE /ontology` |
| [單筆與批次編輯 Concept](modules/ontology/ontology-editor.md) | `ontology-editor` | `POST /ontology/editor`、`POST /ontology/editor/batch` |
| [等價邊與連通分量投影](modules/ontology/ontology-equivalence.md) | `ontology-equivalence` | `POST /ontology/equivalence`、`GET /ontology/equivalence` |
| [Concept 鍵值增刪與版本](modules/ontology/ontology-pair.md) | `ontology-pair` | `POST /ontology/pair` |
| [Concept 清單](modules/ontology/ontology-query.md) | `ontology-query` | `POST /ontology/query` |
| [註冊 Concept](modules/ontology/ontology-registry.md) | `ontology-registry` | `POST /ontology/registry` |
| [概念關係詳情](modules/ontology/ontology-relationship.md) | `ontology-relationship` | `POST /ontology/relationship` |
| [概念圖根分類與鄰居分頁](modules/ontology/ontology-resolver.md) | `ontology-resolver` | `POST /ontology/resolver` |
| [Concept 共用契約與識別策略](modules/ontology/schema.md) | `schema` | 集中 Concept 註冊、關聯、鍵值與等價的可傳遞形狀。 |

### [recommendation](../../backend/src/modules/recommendation/index.ts)（1）

| 設計文件 | 子目錄 | HTTP 或內部職責 |
|---|---|---|
| [隨機推薦](modules/recommendation/recommendation-random.md) | `recommendation-random` | `POST /recommendation/random` |

### [search](../../backend/src/modules/search/index.ts)（3）

| 設計文件 | 子目錄 | HTTP 或內部職責 |
|---|---|---|
| [跨實體搜尋與排序](modules/search/global-search.md) | `global-search` | `POST /search` |
| [搜尋文件與索引設定](modules/search/index.md) | `index` | 定義 archives 和 concepts 的文件、控制代碼、設定及存取函式。 |
| [搜尋同步工作與租約](modules/search/sync.md) | `sync` | 從 PostgreSQL 專用 Outbox 將實體變更傳至搜尋索引。 |

### [statistics](../../backend/src/modules/statistics/index.ts)（1）

| 設計文件 | 子目錄 | HTTP 或內部職責 |
|---|---|---|
| [統計總覽](modules/statistics/statistics-overview.md) | `statistics-overview` | `GET /statistics/overview` |

### [system](../../backend/src/modules/system/index.ts)（1）

| 設計文件 | 子目錄 | HTTP 或內部職責 |
|---|---|---|
| [原始串流與下載](modules/system/archive.md) | `archive` | `GET /download/{fileId}`、`GET /raw/{fileId}` |

## 共用實作與歷史

- [應用組裝](../../backend/src/app)、[核心派送與執行](../../backend/src/kernel)、[Workflow](../../backend/src/workflow)、[跨程序契約](../../backend/src/contracts)、[基礎設施](../../backend/src/infrastructure)與 [Python Worker](../../python/graph_refinement) 的協作見[架構總覽](ARCHITECTURE.md)。
- 領域層共用檔案另有 [Activity schema](../../backend/src/modules/activity/activity.schema.ts)、[File 格式查詢](../../backend/src/modules/archive/file-format.ts)及 [Ontology 命名空間](../../backend/src/modules/ontology/constants.ts)。跨領域另見[共用 schema 與 JSON 轉換](../../backend/src/shared)、[陣列、物件及數值工具](../../backend/src/utils)。
- [概念等價設計歷史](../concept-equivalence.md)、[集合編輯器](../concept-set-editor.md)、[上傳計畫](../upload-plan.md)保留原始決策、前端工作方式、範例與當時驗證紀錄。現況與舊路徑差異見[核對紀錄](REVIEW.md)。
- [測試入門](../testing/getting-started.md)與[既有測試索引](../tests/index.md)提供延伸閱讀。模組頁直接引用[後端測試](../../backend/test)和 [Python 測試](../../python/tests)，避免把歷史手冊當成本次執行結果。
