# Archive 清單與雙向游標

[文件索引](../../README.md) · [系統架構](../../ARCHITECTURE.md) · [資料模型](../../DATA_MODEL.md)

## 1. 模組概述

以單一父範圍瀏覽、篩選和雙向分頁，保留歸屬資料並選擇性補齊內容。

## 2. 設計目標與原因

**設計依據**　先在圖中決定符合條件的唯一實體、頁界與數量，避免在補值後才過濾而縮短頁面。雙修訂值分別追蹤局部成員與跨範圍投影變化。

## 3. 職責與邊界

queryArchive 目前只分派 LIST_ARCHIVE。清單沒有修改位置的能力，重排需另取完整快照。

## 4. 程式碼結構

入口與實作見 [archive/archive-query](../../../../backend/src/modules/archive/archive-query)。

- 模組根目錄　[archive-query.handler.ts](../../../../backend/src/modules/archive/archive-query/archive-query.handler.ts)、[archive-query.route.ts](../../../../backend/src/modules/archive/archive-query/archive-query.route.ts)、[archive-query.schema.ts](../../../../backend/src/modules/archive/archive-query/archive-query.schema.ts)、[archive-query.service.ts](../../../../backend/src/modules/archive/archive-query/archive-query.service.ts)、[index.ts](../../../../backend/src/modules/archive/archive-query/index.ts)
- `list-archive`　[list-archive.cursor.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.cursor.ts)、[list-archive.cypher.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.cypher.ts)、[list-archive.graph-repository.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.graph-repository.ts)、[list-archive.input.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.input.ts)、[list-archive.mapper.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.mapper.ts)、[list-archive.repository.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.repository.ts)、[list-archive.request-schema.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.request-schema.ts)、[list-archive.response-schema.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.response-schema.ts)、[list-archive.revision.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.revision.ts)、[list-archive.service.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.service.ts)、[list-archive.sort-plan.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.sort-plan.ts)、[list-archive.structure-schema.ts](../../../../backend/src/modules/archive/archive-query/list-archive/list-archive.structure-schema.ts)

跨目錄追蹤見 [file-format.ts](../../../../backend/src/modules/archive/file-format.ts)、[pipeline.py](../../../../python/graph_refinement/core/pipeline.py)。

## 5. API 契約

共同前綴為 `/api/v1`。以下為路由宣告，欄位記法見[規範](../../DOCUMENTATION_STANDARD.md)。

### POST /archive/query

- 輸入為 `{query: {scope: {type: ROOT} 或 {type: PARENT, parentId: uuid}, showDeleted?: boolean, archiveType?: [WORK/SERIES/COLLECTION/FILE_CONTAINER], type: LIST_ARCHIVE, includeEquivalent?: boolean, conceptFilter?: {and?: [uuid], or?: [uuid], not?: [uuid]}, search?: string, sort?: [{field: position/name/createdAt/updatedAt, direction: asc/desc}], pageSize?: integer≥1≤100, cursor?: string/null, include?: {currentFile?: boolean, conceptList?: boolean, conceptCount?: boolean}}}`。
- `200` 回應為 `{type: LIST_ARCHIVE, data: {archiveList: [{archive: {id: string, name: string, description: string/null, metadata: JSON 或 null, type: WORK/SERIES/COLLECTION/FILE_CONTAINER, createdAt: date-time, updatedAt: date-time}, placement: {parent: {type: ROOT} 或 {type: ARCHIVE, archiveId: uuid}, position: string, deletionId: uuid 或 null, deletedAt: date-time 或 null}, currentFileId?: uuid 或 null, currentFileFormat?: {mimeType: string/null, extensionCode: string/null}, conceptList?: [{conceptId: uuid, type: string/null}], conceptCount?: integer≥0}], pagination: {total: integer≥0, pageSize: integer, nextCursor: string/null, previousCursor: string/null, hasNextPage: boolean, hasPreviousPage: boolean}}}`。
- 另列狀態碼 400。

預設顯示有效歸屬、所有類型、空搜尋、position 升冪、每頁 30、cursor 為 null，三個 include 皆關閉。名稱搜尋去首尾空白，排序欄位不得重複。顯式空排序最後仍有 ID。

## 6. 資料模型

範圍為 Root 或指定 Archive。r 提供 position、deletedAt、deletionId。createdAt 對應 sourceCreatedAt，updatedAt 取 sourceUpdatedAt 或回退至 sourceCreatedAt。時間游標保留圖端字串，以 datetime 轉回比較。

## 7. 執行流程

1. 每個概念條件獨立展開成排序後的成員群，未展開時為單元素。計算查詢指紋，驗證續頁游標。
2. 同一 executeRead 中讀修訂值、執行清單、重讀修訂值。首頁才以相同條件 count(DISTINCT i.id)，後頁沿用游標 total。
3. 取 pageSize 加一筆判斷是否尚有資料，截頁後將反向頁倒回顯示順序。按需取 DISPLAY_AS 第一項、概念或計數。
4. hydrateArchiveList 平行查 Archive 和目前檔案格式，再依圖順序組合。用首列產生 PREVIOUS、末列產生 NEXT，不可續頁時填 null。

## 8. 核心邏輯與演算法

### 過濾與去重

先篩選範圍的直接邊、圖標籤及名稱不分大小寫子字串。and 要求每群至少命中一員，非空 or 要求任一群，not 排除任一命中。直接、Statement 鍵或值皆可命中。showDeleted 同時放寬邊與概念過濾。相同節點有多條位置時優先有效，再按 position、deletedAt、deletionId 選一條。概念投影分別收集值、鍵與直接關聯，conceptCount 對 conceptId 再去重。

### 複合排序與頁界

依輸入優先序組合白名單表達式，最後補 i.id 升冪。每一項產生「前項全相等且此項越過邊界」的條件，再以 OR 合併。例如名稱升冪同名時改比 ID。可空欄位兩者皆 null 算相等，升冪時 null 在尾、降冪在首。反向頁翻轉所有方向，含 ID。游標值數量必須等於自訂排序欄位數，position 不可為 null。

## 9. 業務規則與不變條件

版本 1 游標帶方向、邊界 ID、值列、total、修訂值、指紋和 30 分鐘期限。SHA-256 指紋含範圍、刪除選項、排序後類型、搜尋、排序順序、概念條件與等價展開、頁大小及投影。JSON 經 base64url 編碼並以 HMAC-SHA256 簽署，不提供內容保密。

## 10. Workflow 與事件

無 Workflow。受 Worker 更新父 _collectionRevision 及 Root._archiveDataRevision 影響，兩者各自預設 1，以十進位字串傳遞。

## 11. 一致性、併發與冪等性

查詢前後及續頁都比對兩種修訂值。等價關係另靠展開內容的指紋辨識變化。SQL 補值在圖查詢之後，不屬於圖交易。

## 12. 錯誤處理與復原

拆段、簽章、結構或值列不合回 400 INVALID_CURSOR。過期、查詢變更、修訂不符或續頁範圍消失回 409 CURSOR_STALE，應從首頁重讀。Archive 缺列或無法解析回 503 ARCHIVE_PROJECTION_STALE。首次範圍異常拋一般錯誤。

## 13. 模組依賴與互動

推薦共用 hydrateArchiveList。等價服務提供群組，Cypher 片段負責概念存在性和刪除政策。

相關設計見 [共用圖查詢片段](../graph/cypher.md)、[等價邊與連通分量投影](../ontology/ontology-equivalence.md)、[完整子項順序](archive-order.md)、[隨機推薦](../recommendation/recommendation-random.md)。

## 14. 測試規格與覆蓋

單元測試涵蓋指紋、精度、混合方向與 null 邊界。整合測試驗證雙向分頁、概念計數和展開，端對端測試驗證成員變更使舊游標失效。

驗證依據見 [單元 · archive-contract](../../../../backend/test/unit/archive-contract.spec.ts)、[單元 · archive-cursor](../../../../backend/test/unit/archive-cursor.spec.ts)、[單元 · archive-sort](../../../../backend/test/unit/archive-sort.spec.ts)、[整合 · list-archive](../../../../backend/test/integration/list-archive.spec.ts)、[整合 · archive-concept-count](../../../../backend/test/integration/archive-concept-count.spec.ts)、[整合 · equivalence](../../../../backend/test/integration/equivalence.spec.ts)、[端對端 · archive](../../../../backend/test/e2e/archive.spec.ts)。

## 15. 已知限制與技術債

**差異**　路由只列 200、400，服務另拋 409、503。**已知限制**　全域資料修訂值變動可能令不相關範圍也需重讀。
